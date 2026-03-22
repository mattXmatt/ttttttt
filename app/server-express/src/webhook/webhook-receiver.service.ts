import { Request, Response } from "express";
import { prisma } from "../config/prisma"
import { StepType, ExecutionStatus } from "@prisma/client";
import { Executor } from "../execution/executor";
import { ConditionEvaluator } from "../execution/condition-evaluator";
import { WebhookNormalizerLoader } from "./webhook-normalizer-loader";

// POST /webhooks/:service/:event
export const receiveWebhook = async (req: Request, res: Response) => {
    const { service, event } = req.params;
    const payload = req.body;
    console.info("Received webhook", { serviceName: service, eventName: event });

    try {
        // check service and event exist
        const { dbService, dbEvent } = await validateWebhookEvent(service, event);
        if (!dbService || !dbEvent)
            return res.json({ success: false, triggered: 0 });

        // normalize webhook payload
        const triggerData = await WebhookNormalizerLoader.normalize(service, event, payload);
        console.info("Normalized trigger data:", JSON.stringify(triggerData, null, 2));

        // find applets listening for this webhook
        const applets = await findAppletsForWebhook(dbEvent.id);
        console.info("Found applets to trigger", { count: applets.length });

        // execute each applet
        let triggeredCount = 0;
        for (const applet of applets) {
            const success = await executeAppletFromWebhook(applet, triggerData);
            if (success)
                triggeredCount++;
        }

        return res.json({ success: true, triggered: triggeredCount });
    } catch (error) {
        console.error(error, "Webhook processing error");
        return res.json({ success: false, triggered: 0 });
    }
};

async function validateWebhookEvent(serviceName: string, eventName: string):
    Promise<{ dbService: any; dbEvent: any }>
{
    const dbService = await prisma.service.findUnique({where: { name: serviceName }});

    if (!dbService) {
        console.warn("Service not found", {name: serviceName});
        return { dbService: null, dbEvent: null };
    }

    const dbEvent = await prisma.event.findFirst({
        where: {
            serviceId: dbService.id,
            name: eventName,
            type: "TRIGGER",
        },
    });

    if (!dbEvent) {
        console.warn("Event not found", {name: serviceName, event: eventName});
        return { dbService, dbEvent: null };
    }

    return { dbService, dbEvent };
}

async function findAppletsForWebhook(eventId: string)
{
    return prisma.applet.findMany({
        where: {
            isActive: true,
            appletSteps: {
                some: {
                    eventId,
                    type: StepType.TRIGGER,
                },
            },
        },
        include: {
            appletSteps: {
                include: {
                    event: {
                        include: {
                            service: {
                                include: { provider: true }
                            }
                        }
                    },
                    connection: true,
                },
                orderBy: { execIndex: "asc" },
            },
        },
    });
}

export async function executeAppletFromWebhook(applet: any, triggerData: Record<string, any>): Promise<boolean> {
    try {
        const triggerStep = applet.appletSteps[0];

        if (!evaluateConditions(triggerStep, triggerData)) {
            console.info("Conditions not met for applet", { name: applet.name });
            return false;
        }

        const execution = await createExecutionRecord(applet.id, triggerData);
        const stepResults = await executeActions(applet, triggerData);

        await completeExecution(execution.id, stepResults);

        await updateAppletStats(applet.id, "SUCCESS");

        console.info("Executed applet", { name: applet.name });
        return true;
    } catch (error) {
        console.error(error, "Failed to execute applet", { name: applet.id });
        return false;
    }
}

function evaluateConditions(triggerStep: any, triggerData: Record<string, any>): boolean {
    if (!triggerStep.conditions)
        return true;
    return ConditionEvaluator.evaluate(triggerStep.conditions, triggerData);
}

async function createExecutionRecord(appletId: string, triggerData: Record<string, any>) {
    return prisma.appletExecution.create({
        data: {
            appletId,
            status: ExecutionStatus.PENDING,
            triggerData,
        },
    });
}

async function executeActions(applet: any, triggerData: Record<string, any>): Promise<any[]> {
    const actionSteps = applet.appletSteps.filter((s: any) => s.type === StepType.ACTION);

    const stepResults: any[] = [];

    for (const actionStep of actionSteps) {
        const context = {
            trigger: triggerData,
            previous: stepResults,
        };

        const result = await Executor.execute(
            actionStep.event,
            actionStep.connection,
            actionStep.configuration,
            context
        );

        stepResults.push(result);
    }

    return stepResults;
}

async function completeExecution(executionId: string, stepResults: any[]): Promise<void> {
    await prisma.appletExecution.update({
        where: { id: executionId },
        data: {
            status: ExecutionStatus.SUCCESS,
            stepResults,
            completedAt: new Date(),
        },
    });
}

async function updateAppletStats(appletId: string, status: string): Promise<void> {
    await prisma.applet.update({
        where: { id: appletId },
        data: {
            totalRuns: { increment: 1 },
            lastRunAt: new Date(),
            lastRunStatus: status,
        },
    });
}
