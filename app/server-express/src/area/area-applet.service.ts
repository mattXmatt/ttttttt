import { prisma } from "../config/prisma"
import { Prisma, StepType } from "@prisma/client";
import { ConfigLoaderService} from "../config/config-loader.service";

export interface CreateAppletRequest
{
    userId: string;
    name: string;
    description?: string;
    isPublic?: boolean;
    steps: Array<{
        type: "trigger" | "action";
        eventId: string;
        connectionId: string;
        execIndex: number;
        configuration?: Record<string, any>;
        conditions?: Record<string, any>;
        schedule?: string;
        delayMinutes?: number;
    }>;
}

export interface CreateAppletFromPrebuiltRequest
{
    userId: string;
    prebuiltAppletId: string;
    configuration: Record<string, any>;
    connectionMappings: Record<string, string>;
}

export class AppletService
{
    // Crud : CREATE methods
    static async createApplet(request: CreateAppletRequest)
    {
        for (const step of request.steps) {
            const connection = await prisma.oAuthConnection.findUnique({
                where: {id: step.connectionId},
            });

            if (!connection || connection.userId !== request.userId)
                throw new Error(`Invalid connection: ${step.connectionId}`);
        }

        if (request.steps.length === 0 || request.steps[0].type !== "trigger")
            throw new Error("First step must be a trigger");

        for (const stepData of request.steps) {
            const event = await prisma.event.findFirst({
                where: {id: stepData.eventId},
            });
            if (!event)
                throw new Error(`Event not found: ${stepData.eventId}`);
        }

        return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
            const applet = await tx.applet.create({
                data: {
                    userId: request.userId,
                    name: request.name,
                    description: request.description,
                    isPublic: request.isPublic ?? false,
                    isActive: true,
                },
            });

            for (const stepData of request.steps) {
                const event = await tx.event.findUnique({ where: { id: stepData.eventId }});
                if (!event)
                    throw new Error(`Event not found: ${stepData.eventId}`);
                await tx.appletStep.create({
                    data: {
                        appletId: applet.id,
                        eventId: stepData.eventId,
                        serviceId: event.serviceId,
                        connectionId: stepData.connectionId,
                        type: stepData.type === "trigger" ? StepType.TRIGGER : StepType.ACTION,
                        execIndex: stepData.execIndex,
                        configuration: stepData.configuration,
                        conditions: stepData.conditions,
                        schedule: stepData.schedule,
                        delayMinutes: stepData.delayMinutes,
                    },
                });
            }

            return tx.applet.findUnique({
                where: { id: applet.id },
                include: {
                    appletSteps: {
                        include: {
                            event: {
                                include: {
                                    service: true,
                                },
                            },
                            connection: true,
                        },
                    },
                },
            });
        });
    }

    static async createFromPrebuilt(request: CreateAppletFromPrebuiltRequest)
    {
        const prebuiltConfigResponse = await ConfigLoaderService.getPrebuiltApplet(request.prebuiltAppletId);

        if (!prebuiltConfigResponse || !prebuiltConfigResponse.success || !prebuiltConfigResponse.result)
            throw new Error(`Prebuilt applet not found: ${request.prebuiltAppletId}`);

        const prebuiltConfig = prebuiltConfigResponse.result as any;

        if (!prebuiltConfig.isActive)
            throw new Error(`Prebuilt applet is not active: ${request.prebuiltAppletId}`);

        for (const step of prebuiltConfig.steps) {
            const serviceId = step.serviceId;

            // Check if service requires OAuth
            const serviceConfigResponse = await ConfigLoaderService.getService(serviceId);

            if (!serviceConfigResponse || !serviceConfigResponse.success || !serviceConfigResponse.result)
                throw new Error(`Service config not found: ${serviceId}`);

            const serviceConfig = serviceConfigResponse.result as any;

            if (!serviceConfig.requiresOAuth) {
                // Fetch the actual service from database to get its ID
                const dbService = await prisma.service.findUnique({
                    where: { name: serviceConfig.name }
                });

                if (!dbService)
                    throw new Error(`Service not found in database: ${serviceConfig.name}`);

                // Create or get a system connection for this user + service
                let connection = await prisma.oAuthConnection.findFirst({
                    where: {
                        userId: request.userId,
                        serviceId: dbService.id
                    }
                });
                if (!connection) {
                    connection = await prisma.oAuthConnection.create({
                        data: {
                            user: { connect: { id: request.userId } },
                            provider: { connect: { id: dbService.providerId } },
                            service: { connect: { id: dbService.id } },
                            accessToken: `system-token-for-user-${request.userId}-service-${dbService.id}`,
                        }
                    });
                }

                request.connectionMappings[serviceId] = connection.id;
            } else {
                // For OAuth services, verify the connection was provided
                const connectionId = request.connectionMappings[serviceId];
                if (!connectionId)
                    throw new Error(`Missing connection for OAuth service: ${serviceId}`);

                // Verify the connection exists and belongs to the user
                const connection = await prisma.oAuthConnection.findUnique({
                    where: { id: connectionId },
                });
                if (!connection || connection.userId !== request.userId)
                    throw new Error(`Invalid connection for service ${serviceId}`);
            }
        }

        // replace config template variables with replaceVariables method
        const processedSteps = prebuiltConfig.steps.map((step: any, index: number) =>
        {
            const configuration = this.replaceVariables(
                step.configuration || {},
                request.configuration
            );
            const conditions = step.conditions?.map((condition: any) => ({
                ...condition,
                value: this.replaceVariables(condition.value, request.configuration),
            }));
            const serviceId = step.serviceId;
            const connectionId = request.connectionMappings[serviceId];

            return {
                type: step.type,
                eventId: step.eventId,
                connectionId,
                execIndex: index,
                configuration,
                conditions: conditions ? { conditions } : undefined,
                schedule: step.timing?.schedule,
                delayMinutes: step.timing?.delayMinutes,
            };
        });

        return this.createApplet({
            userId: request.userId,
            name: prebuiltConfig.displayName,
            description: prebuiltConfig.description,
            isPublic: false, // user instances are private by default
            steps: processedSteps,
        });
    }

    private static replaceVariables(obj: any, config: Record<string, any>): any
    {
        if (typeof obj === "string")
            return obj.replace(/\{\{config\.(\w+)\}\}/g, (_, key) => {
                return config[key] ?? "";
            });

        if (Array.isArray(obj))
            return obj.map(item => this.replaceVariables(item, config));

        if (typeof obj === "object" && obj !== null) {
            const result: Record<string, any> = {};
            for (const [key, value] of Object.entries(obj))
                result[key] = this.replaceVariables(value, config);
            return result;
        }

        return obj;
    }

    // cRud : READ methods (getters)

    static async getUserApplets(userId: string)
    {
        return prisma.applet.findMany({
            where: {userId},
            include: {
                appletSteps: {
                    include: {
                        event: {
                            include: {
                                service: true,
                            },
                        },
                    },
                    orderBy: {execIndex: "asc"},
                },
            },
            orderBy: {createdAt: "desc"},
        });
    }

    static async getPublicApplets()
    {
        return ConfigLoaderService.getPublicPrebuiltApplets();
    }

    // crUd : UPDATE methods

    static async toggleApplet(appletId: string, userId: string, isActive: boolean)
    {
        const applet = await prisma.applet.findUnique({
            where: {id: appletId},
        })

        if (!applet)
            throw new Error("Applet not found");
        if (applet.userId !== userId)
            throw new Error("Unauthorized");

        return prisma.applet.update({
            where: {id: appletId},
            data: {isActive},
        });
    }

    static async togglePublic(appletId: string, userId: string, isPublic: boolean)
    {
        const applet = await prisma.applet.findUnique({
            where: {id: appletId},
        });

        if (!applet)
            throw new Error("Applet not found");
        if (applet.userId !== userId)
            throw new Error("Unauthorized");

        return prisma.applet.update({
            where: { id: appletId},
            data: {isPublic},
        });
    }

    // cruD : DELETE methods

    static async deleteApplet(appletId: string, userId: string)
    {
        const applet = await prisma.applet.findUnique({
            where: {id: appletId},
        });

        if (!applet)
            throw new Error("Applet not found");
        if (applet.userId !== userId)
            throw new Error("Unauthorized");

        return prisma.applet.delete({
            where: {id: appletId},
        });
    }
}
