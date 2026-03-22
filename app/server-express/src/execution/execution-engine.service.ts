import { prisma } from "../config/prisma"
import { StepType, ExecutionStatus } from "@prisma/client";
import { Executor } from "./executor";
import { ConditionEvaluator } from "./condition-evaluator";

const WEBHOOK_TRIGGERS = [
  'discord_new_message_in_channel',
  'discord_user_joins_server',
  'github_new_push',
  'github_on_assignation',
  'gitlab_new_commit_pushed',
  'gitlab_merge_request_opened'
];

export class ExecutionEngine {
  private isRunning = false;
  private checkInterval = 10000;
  private sleepTimeout: NodeJS.Timeout | null = null;
  private sleepResolve: (() => void) | null = null;

  async start(): Promise<void> {
    if (this.isRunning) {
      console.info("AREA Core is already running");
      return;
    }
    Executor.clearCache();
    this.isRunning = true;
    console.info("Area Core started");
    while (this.isRunning) {
      try {
        await this.processApplets();
      } catch (error) {
        console.error(error, "Error in AREA Core");
      }
      await this.sleep(this.checkInterval);
    }
  }

  stop(): void {
    console.info("Stop AREA Core...");
    this.isRunning = false;
    if (this.sleepTimeout) {
      clearTimeout(this.sleepTimeout);
      this.sleepTimeout = null;
    }
    if (this.sleepResolve) {
      this.sleepResolve();
      this.sleepResolve = null;
    }
  }

  private async processApplets(): Promise<void> {
    const applets = await prisma.applet.findMany({
      where: {
        isActive: true,
        userId: { not: null }
      },
      include: {
        appletSteps: {
          where: {type: StepType.TRIGGER},
          include: {
            event: {
              include: {
                service: { include: { provider: true } }
              }
            },
            connection: true,
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    console.info("Checking active applets", {count: applets.length});

    for (const applet of applets) {
      try {
        await this.processApplet(applet);
      } catch (error) {
        console.error(error, "Error processing applet", {name: applet.id});
      }
    }
  }

  private async processApplet(applet: any): Promise<void> {
    const triggerStep = applet.appletSteps[0];
    if (!triggerStep) {
      return;
    }

    const eventId = triggerStep.event.id;
    if (WEBHOOK_TRIGGERS.includes(eventId))
      return;

    const shouldCheck = this.shouldCheckTrigger(
      triggerStep.lastCheckedAt,
      triggerStep.event.pollInterval
    );

    if (!shouldCheck) return;

    await prisma.appletStep.update({
      where: { id: triggerStep.id },
      data: { lastCheckedAt: new Date() },
    });

    console.info("Checking trigger for applet", {name: applet.name});

    let oauthConnection = triggerStep.connection;

    if (!oauthConnection && applet.userId) {
      oauthConnection = await prisma.oAuthConnection.findFirst({
        where: {
          userId: applet.userId,
          providerId: triggerStep.event.service.providerId,
          serviceId: null,
        }
      });
    }

    if (!oauthConnection) {
      return;
    }

    const triggerResult = await Executor.execute(
      triggerStep.event,
      oauthConnection,
      {
        ...triggerStep.configuration,
        uniqueKey: `${triggerStep.id}`
      },
      undefined,
      (triggerStep as any).triggerState ?? {}
    );

    if (triggerResult.state) {
      await prisma.appletStep.update({
        where: { id: triggerStep.id },
        data: { triggerState: triggerResult.state },
      });
    }

    if (!triggerResult.triggered) {
      return;
    }
    console.info("Trigger fired for applet", {name: applet.name});

    if (triggerStep.conditions) {
        const conditionsPassed = ConditionEvaluator.evaluate(
        triggerStep.conditions,
        triggerResult.data
      );
    if (!conditionsPassed) {
        console.info("Conditions not met for applet", {name: applet.name});
        return;
      }
    }
    const execution = await prisma.appletExecution.create({
      data: {
        appletId: applet.id,
        status: ExecutionStatus.PENDING,
        triggerData: triggerResult.data,
      },
    });

    try {
      await this.executeActions(applet.id, applet.userId, triggerResult.data, execution.id);

      await prisma.appletExecution.update({
        where: { id: execution.id },
        data: {
          status: ExecutionStatus.SUCCESS,
          completedAt: new Date(),
        },
      });

      await prisma.applet.update({
        where: { id: applet.id },
        data: {
          totalRuns: { increment: 1 },
          lastRunAt: new Date(),
          lastRunStatus: "SUCCESS",
        },
      });

      console.info("Successfully executed applet", {name: applet.name});
    } catch (error) {
      await prisma.appletExecution.update({
        where: { id: execution.id },
        data: {
          status: ExecutionStatus.FAILED,
          error: error instanceof Error ? error.message : "Unknown error",
          completedAt: new Date(),
        },
      });

      await prisma.applet.update({
        where: { id: applet.id },
        data: {
          lastRunAt: new Date(),
          lastRunStatus: "FAILED",
        },
      });

      console.error(error, "Failed to execute applet", {name: applet.name});
    }
  }

  private async executeActions(
    appletId: string,
    userId: string,
    triggerData: any,
    executionId: string
  ): Promise<void> {
    const actionSteps = await prisma.appletStep.findMany({
      where: {
        appletId,
        type: StepType.ACTION,
      },
      include: {
        event: {
          include: {
            service: { include: { provider: true } }
          }
        },
        connection: true,
      },
      orderBy: { execIndex: "asc" },
    });

    const stepResults: any[] = [];

    for (const actionStep of actionSteps) {
      if (actionStep.delayMinutes && actionStep.delayMinutes > 0) {
        console.info("Delaying action", {minutes: actionStep.delayMinutes});
        await this.sleep(actionStep.delayMinutes * 60 * 1000);
      }

      let oauthConnection = actionStep.connection;

      if (!oauthConnection && userId) {
        oauthConnection = await prisma.oAuthConnection.findFirst({
          where: {
            userId: userId,
            providerId: actionStep.event.service.providerId,
            serviceId: null,
          }
        });
      }

      const context = {
        trigger: triggerData,
        previous: stepResults,
      };

      const result = await Executor.execute(
        actionStep.event,
        oauthConnection,
        actionStep.configuration,
        context
      );

      stepResults.push(result);

      await prisma.appletExecution.update({
        where: { id: executionId },
        data: { stepResults },
      });
    }
  }

  private shouldCheckTrigger(lastCheckedAt: Date | null, pollInterval: number | null): boolean {
    if (!pollInterval) return false;
    if (!lastCheckedAt) return true;

    const now = Date.now();
    const lastCheck = lastCheckedAt.getTime();
    const intervalMs = pollInterval;

    return now - lastCheck >= intervalMs;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.sleepResolve = resolve;
      this.sleepTimeout = setTimeout(() => {
        this.sleepTimeout = null;
        this.sleepResolve = null;
        resolve();
      }, ms);
    });
  }
}

export const executionEngine = new ExecutionEngine();
