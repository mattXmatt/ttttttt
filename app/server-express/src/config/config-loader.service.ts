import * as fs from "fs";
import * as path from "path";
import {
    ProviderConfig,
    ServiceConfig,
    TriggerConfig,
    ActionConfig,
    PrebuiltAppletConfig,
} from "../area/area.interface";
import { CreateServiceDto, ServiceDto, ServiceResponse } from "../service/service.interface";
import {env} from "../env"
import { ServiceService } from "../service/service.service";
import { AppletService } from "../applet/applet.service";
import { AppletDto, CreateAppletDto, ResponseApplet } from "../applet/applet.interface";
import { EventService } from "../event/event.service";
import { EventDto, ResponseEvent } from "../event/event.interface";
import { ProviderService } from "../provider/provider.service";
import { ResponseProvider } from "../provider/provider.interface";

const PROVIDERS_DIR = path.join(env.CONFIG_DIR, "providers");
const APPLETS_DIR = path.join(env.CONFIG_DIR, "applets");
const serviceService = new ServiceService();
const appletService = new AppletService();
const eventService = new EventService();
const providerService = new ProviderService();

export class ConfigLoaderService
{

    private static initialized = false;
    private static stats = {
        providers: 0,
        services: 0,
        triggers: 0,
        actions: 0,
        applets: 0
    };

    // Load JSON configs without creating in database (for sync service)
    static async loadConfigsFromJSON(): Promise<void>
    {
        console.log("Loading AREA configurations from JSON...");

        this.stats = { providers: 0, services: 0, triggers: 0, actions: 0, applets: 0 };

        // Only load providers into database (they're needed for services lookup)
        await this.loadProviders();

        // Note: Services, triggers, and actions are loaded but NOT created in DB
        // ConfigSyncService will handle the database sync

        console.log("Loaded from JSON:", this.stats);
    }

    static async initialize(): Promise<void>
    {
        if (this.initialized)
            return;

        await this.loadConfigsFromJSON();
        this.initialized = true;
    }

    private static async loadProviders(): Promise<void>
    {
        if (!fs.existsSync(PROVIDERS_DIR)) {
            console.warn("Providers directory not found", {dir: PROVIDERS_DIR});
            return;
        }

        const providerDirs = fs.readdirSync(PROVIDERS_DIR, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);

        for (const providerName of providerDirs) {
            const providerConfigPath =
                path.join(PROVIDERS_DIR, providerName, "provider.json");

            if (fs.existsSync(providerConfigPath)) {
                try {
                    const config: ProviderConfig = JSON.parse(
                        fs.readFileSync(providerConfigPath, "utf-8")
                    );

                    providerService.createProvider(config);
                    this.stats.providers++;
                    console.info("Loaded provider", {name: config.displayName});

                } catch (error) {
                    console.error(error, "Failed to load provider", {provider: providerName});
                }
            }
        }
        return;
    }

    private static async loadServices(): Promise<void>
    {
        if (!fs.existsSync(PROVIDERS_DIR))
            return;

        const providerDirs = fs.readdirSync(PROVIDERS_DIR, { withFileTypes: true })
            .filter(dirent => dirent.isDirectory())
            .map(dirent => dirent.name);

        for (const providerName of providerDirs) {
            const providerPath = path.join(PROVIDERS_DIR, providerName);
            const serviceDirs = fs.readdirSync(providerPath, {withFileTypes: true})
                .filter(dirent => dirent.isDirectory())
                .map(dirent => dirent.name);

            for (const serviceName of serviceDirs) {
                const servicePath = path.join(providerPath, serviceName);
                const serviceConfigPath = path.join(servicePath, "service.json");

                if (fs.existsSync(serviceConfigPath)) {
                    try {
                        const config: CreateServiceDto = JSON.parse(
                            fs.readFileSync(serviceConfigPath, "utf-8")
                        );

                        // Try to get existing service first
                        let serviceResponse = await serviceService.getServiceFromName(config.name);

                        if (!serviceResponse.success) {
                            // Service doesn't exist, create it
                            serviceResponse = await serviceService.addNewService(config);

                            if (!serviceResponse.success || !serviceResponse.result) {
                                console.error("Failed to add service", {name: config.name, message: serviceResponse.message});
                                continue;
                            }
                            this.stats.services++;
                            console.info("Loaded service", {name: config.displayName});
                        } else {
                            // Service already exists, just log it
                            console.info("Service already exists, using existing", {name: config.displayName});
                        }

                        const service = serviceResponse.result as any;
                        await this.loadTriggers(servicePath, service.id);
                        await this.loadActions(servicePath, service.id);

                    } catch (error) {
                        console.error(error, "Failed to load service", {service: serviceName});
                    }
                }
            }
        }
        return;
    }

    private static async loadTriggers(servicePath: string, serviceId: string): Promise<void>
    {
        const triggersDir = path.join(servicePath, "triggers");

        if (!fs.existsSync(triggersDir))
            return;

        try {
            const triggerFiles = fs.readdirSync(triggersDir).filter(file => file.endsWith(".json"));
            let loadedCount = 0;

            for (const file of triggerFiles) {
                const triggerPath = path.join(triggersDir, file);
                const trigger = JSON.parse(fs.readFileSync(triggerPath, "utf-8"));

                try {
                    const result = await eventService.createEvent(trigger);
                    if (result.success) {
                        this.stats.triggers++;
                        loadedCount++;
                    }
                } catch (error: any) {
                    // Likely duplicate, skip silently
                }
            }

            if (loadedCount > 0) {
                console.info("Loaded triggers", {count: loadedCount, service: serviceId});
            }
        } catch (error) {
            console.error(error, "Failed to load triggers", {serviceId});
        }
    }

    private static async loadActions(servicePath: string, serviceId: string): Promise<void>
    {
        const actionsDir = path.join(servicePath, "actions");

        if (!fs.existsSync(actionsDir))
            return;

        try {
            const actionFiles = fs.readdirSync(actionsDir).filter(file => file.endsWith(".json"));
            let loadedCount = 0;

            for (const file of actionFiles) {
                const actionPath = path.join(actionsDir, file);
                const action = JSON.parse(fs.readFileSync(actionPath, "utf-8"));

                try {
                    const result = await eventService.createEvent(action);
                    if (result.success) {
                        this.stats.actions++;
                        loadedCount++;
                    }
                } catch (error: any) {
                    // Likely duplicate, skip silently
                }
            }

            if (loadedCount > 0) {
                console.info("Loaded actions", {count: loadedCount, service: serviceId});
            }
        } catch (error) {
            console.error(error, "Failed to load service actions", {service: serviceId});
        }
    }

    private static async loadPrebuiltApplets(): Promise<void>
    {
        if (!fs.existsSync(APPLETS_DIR)) {
            console.warn("Applets directory not found", {dir: APPLETS_DIR});
            return;
        }

        const appletFiles =
            fs.readdirSync(APPLETS_DIR).filter(file => file.endsWith(".json"));

        for (const file of appletFiles) {
            const appletPath = path.join(APPLETS_DIR, file);

            try {
                const config: CreateAppletDto = JSON.parse(
                    fs.readFileSync(appletPath, "utf-8")
                );

                const existingApplets = await appletService.getAllApplets();
                if (existingApplets.success && existingApplets.result) {
                    const exists = (existingApplets.result as AppletDto[]).some(
                        (applet) => applet.name === config.name && applet.userId === config.userId
                    );

                    if (exists) {
                        console.info(`Applet already exists, skipping: ${config.name}`);
                        continue;
                    }
                }

                if (!config.userId) {
                    console.error("Applet missing userId", {applet: config.name});
                    continue;
                }

                const res = await appletService.createApplet(config, config.userId);
                this.stats.applets++;
                console.info(`Loaded applet: ${config.name}`);

            } catch (error) {
                console.error(error, `Failed to load applet ${file}:`);
            }
        }
        return;
    }

    // Providers helper methods

    static getProvider(providerId: string): Promise<ResponseProvider>
    {
        return providerService.getProviderById(providerId);
    }

    static getAllProviders(): Promise<ResponseProvider>
    {
        return providerService.getAllProviders();
    }

    // Services helper methods

    static getService(serviceId: string): Promise<ServiceResponse> | undefined
    {
        return serviceService.getServiceFromId(serviceId);
        // return this.servicesCache.get(serviceId);
    }

    static async getAllServices(): Promise<ServiceResponse>
    {
        const response = await serviceService.getServices();
        if (!response.success || !response.result) {
            return { success: false, message: response.message || "No services found", result: [] };
        }
        return response;
    }

    static async getServicesByProvider(providerId: string): Promise<ServiceResponse>
    {
        try {
            const allServices = await serviceService.getServices();

            if (!allServices.success || !Array.isArray(allServices.result)) {
                return { success: false, message: "Failed to get services", result: [] };
            }

            const filteredServices = allServices.result.filter(
                (service: any) => service.providerId === providerId
            );

            return { success: true, result: filteredServices };
        } catch (error: any) {
            console.error("Error in getServicesByProvider:", error);
            return { success: false, message: "Error", result: [] };
        }
    }

    // Trigger helper methods
    // bro... from an inch from making a devil may cry joke...

    static getTrigger(triggerId: string): Promise<ResponseEvent>
    {
        return eventService.getEventTriggersById(triggerId);
        // return this.triggersCache.get(triggerId);
    }

    static getAllTriggers(): Promise<ResponseEvent>
    {
        return eventService.getAllEventTriggers();
    }

    static getTriggersByService(serviceId: string): Promise<ResponseEvent>
    {
        return eventService.getTriggersByService(serviceId);
    }

    // Actions helper methods

    static getAction(actionId: string): Promise<ResponseEvent>
    {
        return eventService.getEventActionById(actionId);
    }

    static getAllActions(): Promise<ResponseEvent>
    {
        return eventService.getAllEventAction();
    }

    static getActionsByService(serviceId: string): Promise<ResponseEvent>
    {
        return eventService.getActionsByService(serviceId)
    }

    // PrebuiltApplets helper methods

    static async getPrebuiltApplet(appletId: string): Promise<ResponseApplet>
    {
        return await appletService.getAppletById(appletId);
        // return this.appletsCache.get(appletId);
    }

    static async getPublicPrebuiltApplets(): Promise<ResponseApplet>
    {
        try {
            const appletService = new AppletService();
            const res = await appletService.getAllApplets();

            if (!res.success || !res.result) {
                return { success: false, message: "Failed to fetch applets", result: [] };
            }

            const publicApplets = (res.result as AppletDto[])
                .filter(applet => applet.isPublic && applet.isActive);

            return { success: true, result: publicApplets };
        } catch (error: any) {
            console.error("Error in getPublicPrebuiltApplets :", error);
            return { success: false, message: "Error", result: [] };
        }
    }

    static async getPrebuiltAppletsByCategory(category: string): Promise<ResponseApplet>
    {
        try {
            const appletService = new AppletService();
            const res = await appletService.getAllApplets();

            if (!res.success || !res.result) {
                return { success: false, message: "Failed to fetch applets", result: [] };
            }

            const filteredApplets = (res.result as AppletDto[])
                .filter(applet =>
                    applet.tags.includes(category) &&
                    applet.isPublic &&
                    applet.isActive
                );

            return { success: true, result: filteredApplets };
        } catch (error: any) {
            console.error("Error in getPrebuiltAppletsByCategory :", error);
            return { success: false, message: "Error", result: [] };
        }
    }

    // Other

    static async reload(): Promise<void>
    {
        console.info("Reloading AREA configurations...");
        this.initialized = false;
        await this.initialize();
        console.info("AREA configurations reloaded");
    }
}
