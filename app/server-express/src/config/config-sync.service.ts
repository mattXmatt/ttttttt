import { prisma } from "./prisma"
import { ConfigLoaderService } from "./config-loader.service";
import { StepType } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";
import { env } from "../env";

const PROVIDERS_DIR = path.join(env.CONFIG_DIR, "providers");
const APPLETS_DIR = path.join(env.CONFIG_DIR, "applets");

export class ConfigSyncService
{
    // sync all config to db
    static async syncAll(): Promise<void>
    {
        console.info("Starting configuration synchronization...");
        // idk why but rn I find this sentence going so hard...

        // Sync directly from JSON files to database
        await this.syncProvidersFromJSON();
        await this.syncServicesFromJSON();
        await this.syncEventsFromJSON();
        await this.syncAppletsFromJSON();

        // Show final summary
        await this.showDatabaseSummary();

        console.info("Configuration synchronization completed");
    }

    private static async syncProvidersFromJSON(): Promise<void>
    {
        if (!fs.existsSync(PROVIDERS_DIR)) {
            console.warn("Providers directory not found", { dir: PROVIDERS_DIR });
            return;
        }

        const providerDirs = fs.readdirSync(PROVIDERS_DIR, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);

        for (const providerName of providerDirs) {
            const providerConfigPath = path.join(PROVIDERS_DIR, providerName, "provider.json");

            try {
                if (!fs.existsSync(providerConfigPath)) continue;
                const providerConfig = JSON.parse(fs.readFileSync(providerConfigPath, "utf-8"));
                await prisma.provider.upsert({
                    where: { name: providerConfig.name },
                    update: {
                        displayName: providerConfig.displayName,
                        description: providerConfig.description,
                        iconUrl: providerConfig.iconUrl,
                        websiteUrl: providerConfig.websiteUrl,
                        requiresOAuth: providerConfig.requiresOAuth,
                        oauthProvider: providerConfig.oauthProvider,
                        authorizationUrl: providerConfig.authorizationUrl,
                        tokenUrl: providerConfig.tokenUrl,
                        userInfoUrl: providerConfig.userInfoUrl,
                        defaultScope: providerConfig.defaultScope || [],
                        oauthParams: providerConfig.oauthParams || null,
                        isActive: providerConfig.isActive,
                        updatedAt: new Date(),
                    },
                    create: {
                        name: providerConfig.name,
                        displayName: providerConfig.displayName,
                        description: providerConfig.description,
                        iconUrl: providerConfig.iconUrl,
                        websiteUrl: providerConfig.websiteUrl,
                        requiresOAuth: providerConfig.requiresOAuth,
                        oauthProvider: providerConfig.oauthProvider,
                        authorizationUrl: providerConfig.authorizationUrl,
                        tokenUrl: providerConfig.tokenUrl,
                        userInfoUrl: providerConfig.userInfoUrl,
                        defaultScope: providerConfig.defaultScope || [],
                        oauthParams: providerConfig.oauthParams || null,
                        isActive: providerConfig.isActive,
                    },
                });
                console.info("Synced provider", {name: providerConfig.displayName});
            } catch (error) {
                console.error(error, "Failed to sync provider", {provider: providerName});
            }
        }
    }

    private static async syncServicesFromJSON(): Promise<void>
    {
        if (!fs.existsSync(PROVIDERS_DIR)) return;

        const providerDirs = fs.readdirSync(PROVIDERS_DIR, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);

        for (const providerName of providerDirs) {
            const providerPath = path.join(PROVIDERS_DIR, providerName);
            const serviceDirs = fs.readdirSync(providerPath, { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            for (const serviceName of serviceDirs) {
                const serviceConfigPath = path.join(providerPath, serviceName, "service.json");

                try {
                    if (!fs.existsSync(serviceConfigPath)) continue;
                    const serviceConfig = JSON.parse(fs.readFileSync(serviceConfigPath, "utf-8"));

                const provider = await prisma.provider.findUnique({ where: { name: providerName } });
                if (!provider) {
                    console.error("Provider not found for service", { service: serviceName, provider: providerName });
                    continue;
                }

                await prisma.service.upsert({
                    where: { name: serviceConfig.name },
                    update: {
                        displayName: serviceConfig.displayName,
                        description: serviceConfig.description,
                        iconUrl: serviceConfig.iconUrl,
                        websiteUrl: serviceConfig.websiteUrl,
                        isWebhook: serviceConfig.isWebhook || false,
                        webhookUrl: serviceConfig.webhookUrl || null,
                        webhookSecret: serviceConfig.webhookSecret || null,
                        providerId: provider.id,
                        updatedAt: new Date(),
                    },
                    create: {
                        name: serviceConfig.name,
                        displayName: serviceConfig.displayName,
                        description: serviceConfig.description,
                        iconUrl: serviceConfig.iconUrl,
                        websiteUrl: serviceConfig.websiteUrl,
                        isWebhook: serviceConfig.isWebhook || false,
                        webhookUrl: serviceConfig.webhookUrl || null,
                        webhookSecret: serviceConfig.webhookSecret || null,
                        providerId: provider.id,
                    },
                });
                console.info("Synced service", {name: serviceConfig.displayName});
            } catch (error) {
                    console.error(error, "Failed to sync service", { service: serviceName });
                }
            }
        }
    }

    private static async syncEventsFromJSON(): Promise<void>
    {
        if (!fs.existsSync(PROVIDERS_DIR)) return;

        const providerDirs = fs.readdirSync(PROVIDERS_DIR, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);

        for (const providerName of providerDirs) {
            const providerPath = path.join(PROVIDERS_DIR, providerName);
            const serviceDirs = fs.readdirSync(providerPath, { withFileTypes: true })
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            for (const serviceName of serviceDirs) {
                const servicePath = path.join(providerPath, serviceName);

                // Sync triggers
                await this.syncTriggersFromPath(servicePath);

                // Sync actions
                await this.syncActionsFromPath(servicePath);
            }
        }
    }

    private static async syncAppletsFromJSON(): Promise<void>
    {
        if (!fs.existsSync(APPLETS_DIR)) {
            console.warn("Applets directory not found", { dir: APPLETS_DIR });
            return;
        }

        const appletFiles = fs.readdirSync(APPLETS_DIR).filter(file => file.endsWith(".json"));

        for (const file of appletFiles) {
            const appletPath = path.join(APPLETS_DIR, file);

            try {
                const appletConfig = JSON.parse(fs.readFileSync(appletPath, "utf-8"));
                if (appletConfig.author !== 'official') {
                    continue;
                }

                const stepsWithServiceId = await Promise.all(appletConfig.steps.map(async (step: any) => {
                    const event = await prisma.event.findUnique({ where: { id: step.eventId }, select: { serviceId: true } });
                    if (!event) {
                        throw new Error(`Event with id ${step.eventId} not found for applet ${appletConfig.name}`);
                    }
                    return { ...step, realServiceId: event.serviceId };
                }));

                const uniqueServiceIds = [...new Set(stepsWithServiceId.map((s: any) => s.realServiceId))];

                await prisma.applet.upsert({
                    where: { name: appletConfig.name },
                    update: {
                        displayName: appletConfig.displayName,
                        description: appletConfig.description,
                        tags: appletConfig.tags,
                        isPublic: appletConfig.isPublic,
                        isActive: appletConfig.isActive,
                        updatedAt: new Date(),
                    },
                    create: {
                        name: appletConfig.name,
                        displayName: appletConfig.displayName,
                        description: appletConfig.description,
                        author: appletConfig.author,
                        tags: appletConfig.tags,
                        isPublic: appletConfig.isPublic,
                        isActive: appletConfig.isActive,
                        userId: null,
                        parameters: appletConfig.configurationTemplate || {},
                        requiredServices: {
                            connect: uniqueServiceIds.map((id: string) => ({ id }))
                        },
                        appletSteps: {
                            create: stepsWithServiceId.map((step: any, index: number) => ({
                                event: { connect: { id: step.eventId } },
                                serviceId: step.realServiceId,
                                type: step.type.toUpperCase(),
                                execIndex: index,
                                configuration: step.configuration || {},
                            }))
                        }
                    }
                });
                console.info("Synced prebuilt applet", { name: appletConfig.displayName });
            } catch (error) {
                console.error(error, "Failed to sync prebuilt applet", { file });
            }
        }
    }

    private static async syncTriggersFromPath(servicePath: string): Promise<void>
    {
        const triggersDir = path.join(servicePath, "triggers");
        if (!fs.existsSync(triggersDir)) return;

        const triggerFiles = fs.readdirSync(triggersDir).filter(file => file.endsWith(".json"));

        for (const file of triggerFiles) {
            try {
                const triggerPath = path.join(triggersDir, file);
                const triggerConfig = JSON.parse(fs.readFileSync(triggerPath, "utf-8"));
                await this.syncEvent(triggerConfig, StepType.TRIGGER);
                console.info("Synced trigger", { name: triggerConfig.displayName });
            } catch (error) {
                console.error(error, "Failed to sync trigger", { file, path: servicePath });
            }
        }
    }

    private static async syncActionsFromPath(servicePath: string): Promise<void>
    {
        const actionsDir = path.join(servicePath, "actions");
        if (!fs.existsSync(actionsDir)) return;

        const actionFiles = fs.readdirSync(actionsDir).filter(file => file.endsWith(".json"));

        for (const file of actionFiles) {
            try {
                const actionPath = path.join(actionsDir, file);
                const actionConfig = JSON.parse(fs.readFileSync(actionPath, "utf-8"));
                await this.syncEvent(actionConfig, StepType.ACTION);
                console.info("Synced action", { name: actionConfig.displayName });
            } catch (error) {
                console.error(error, "Failed to sync action", { file, path: servicePath });
            }
        }
    }

    private static async syncEvent(eventConfig: any, eventType: StepType):
        Promise<void>
    {
        const serviceNameFromJson = eventConfig.serviceId || eventConfig.service;

        const service = await prisma.service.findUnique({
            where: { name: serviceNameFromJson }
        });

        if (!service)
            throw new Error(`Service not found in database: ${eventConfig.serviceId}`);

        const existingEvent = await prisma.event.findUnique({
            where: {
                serviceId_name: {
                    serviceId: service.id,
                    name: eventConfig.name,
                }
            }
        });

        if (existingEvent) {
            await prisma.event.update({
                where: { id: existingEvent.id },
                data: {
                    description: eventConfig.description,
                    type: eventType,
                    updatedAt: new Date(),
                    parametersSchema: eventConfig.parametersSchema ?? undefined,
                    pollInterval: eventConfig.pollInterval ?? 60000,
                },
            });
        } else {
            await prisma.event.create({
                data: {
                    id: eventConfig.id,
                    serviceId: service.id,
                    name: eventConfig.name,
                    description: eventConfig.description,
                    type: eventType,
                    parametersSchema: eventConfig.parametersSchema ?? undefined,
                    pollInterval: eventConfig.pollInterval ?? 60000,
                },
            });
        }
    }

    static async syncService(serviceName: string): Promise<void>
    {
        const servicesResponse = await ConfigLoaderService.getAllServices();

        if (!servicesResponse || !servicesResponse.success || !Array.isArray(servicesResponse.result)) {
            throw new Error("Failed to get services");
        }

        const serviceConfig = (servicesResponse.result as any[]).find((s: any) => s.name === serviceName);

        if (!serviceConfig)
            throw new Error(`Service configuration not found: ${serviceName}`);

        const provider = await prisma.provider.findUnique({ where: { id: serviceConfig.providerId } });
        if (!provider) {
            console.error("Provider not found for service", { service: serviceName, provider: serviceConfig.providerId });
            return;
        }

        await prisma.service.upsert({
            where: { name: serviceConfig.name },
            update: {
                displayName: serviceConfig.displayName,
                description: serviceConfig.description,
                iconUrl: serviceConfig.iconUrl,
                websiteUrl: serviceConfig.websiteUrl,
                isWebhook: serviceConfig.isWebhook || false,
                webhookUrl: serviceConfig.webhookUrl || null,
                webhookSecret: serviceConfig.webhookSecret || null,
                provider: { connect: { id: provider.id } },
                updatedAt: new Date(),
            },
            create: {
                name: serviceConfig.name,
                displayName: serviceConfig.displayName,
                description: serviceConfig.description,
                iconUrl: serviceConfig.iconUrl,
                websiteUrl: serviceConfig.websiteUrl,
                isWebhook: serviceConfig.isWebhook || false,
                webhookUrl: serviceConfig.webhookUrl || null,
                webhookSecret: serviceConfig.webhookSecret || null,
                provider: { connect: { id: provider.id } },
            },
        });

        console.info("Synced service", {name: serviceConfig.displayName});
        return;
    }

    private static async showDatabaseSummary(): Promise<void>
    {
        try {
            const [providers, services, triggers, actions, applets] = await Promise.all([
                prisma.provider.count(),
                prisma.service.count(),
                prisma.event.count({ where: { type: StepType.TRIGGER } }),
                prisma.event.count({ where: { type: StepType.ACTION } }),
                prisma.applet.count({ where: { author: 'official' } }),
            ]);

            console.info("Database summary:", {
                providers,
                services,
                triggers,
                actions,
                prebuilt_applets: applets,
                total_events: triggers + actions
            });
        } catch (error) {
            console.error("Failed to get database summary", error);
        }
    }
}
