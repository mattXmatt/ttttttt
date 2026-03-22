import { VariableReplacer } from "./variable-replacer";
import * as path from "path";
import * as fs from "fs";
import { env } from "../env";
import { prisma } from "../config/prisma";

export class Executor {
    private static executorCache: Map<string, any> = new Map();

    static async execute(event: any, connection: any, configuration: any, context?: any, triggerState?: any): Promise<any> {
        const serviceName = event.service?.name || event.serviceId;
        const eventName = event.name;
        const isAction = event.type === "ACTION";
        const typeLabel = isAction ? "action" : "trigger";

        console.info("Executing event", {type: typeLabel, service: serviceName, name: eventName});

        try {
            const processedConfig = isAction ? VariableReplacer.replace(configuration, context) : configuration;
            const executor = await this.loadExecutor(serviceName, eventName, isAction ? "actions" : "triggers");
            
            if (!executor) throw new Error(`No executor found for ${serviceName}/${eventName}`);
            return await executor.execute(connection, processedConfig, context, triggerState);
        } catch (error) {
            console.error("Execute error", {type: typeLabel, service: serviceName, name: eventName, error});
            return isAction ? error : { triggered: false };
        }
    }

    private static findFileRecursively(dir: string, targetFileWithDashes: string, targetFileWithUnderscores: string): string | null {
        if (!fs.existsSync(dir)) return null;

        const files = fs.readdirSync(dir, { withFileTypes: true });

        for (const file of files) {
            const res = path.resolve(dir, file.name);
            if (file.isDirectory()) {
                const found = this.findFileRecursively(res, targetFileWithDashes, targetFileWithUnderscores);
                if (found) return found;
            } else {
                // On accepte la version avec tirets OU la version avec underscores (.js ou .ts)
                if (file.name === `${targetFileWithDashes}.js` || file.name === `${targetFileWithUnderscores}.js` ||
                    file.name === `${targetFileWithDashes}.ts` || file.name === `${targetFileWithUnderscores}.ts`) {
                    return res;
                }
            }
        }
        return null;
    }

    private static async loadExecutor(serviceId: string, eventName: string, type: "triggers" | "actions"): Promise<any> {
        const cacheKey = `${type}:${serviceId}:${eventName}`;
        if (this.executorCache.has(cacheKey)) return this.executorCache.get(cacheKey);

        try {
            const fileNameWithDashes = eventName.replace(/_/g, "-");
            const fileNameWithUnderscores = eventName.replace(/-/g, "_");
            
            // On cherche directement à la racine du dossier "providers" global.
            const providersDir = path.join(env.CONFIG_DIR, "providers");
            
            const executorPath = this.findFileRecursively(providersDir, fileNameWithDashes, fileNameWithUnderscores);

            // Double vérification : s'assurer que le fichier trouvé est bien dans le sous-dossier "actions" ou "triggers" demandé
            if (!executorPath || !executorPath.includes(`/${type}/`)) {
                return null; 
            }

            const module = await import(executorPath);
            const executor = module.default;

            if (!executor || typeof executor.execute !== "function") throw new Error(`Invalid executor`);

            this.executorCache.set(cacheKey, executor);
            return executor;
        } catch (error) {
            return null;
        }
    }

    static clearCache(): void {
        this.executorCache.clear();
    }

    static async preloadExecutors(): Promise<void> {
        console.info("Preloading executors...");
        try {
            const allEvents = await prisma.event.findMany({
                include: { service: true }
            });

            for (const event of allEvents) {
                const serviceName = event.service?.name || event.serviceId;
                if (serviceName) {
                    const typeFolder = event.type === "TRIGGER" ? "triggers" : "actions";
                    const loaded = await this.loadExecutor(serviceName, event.name, typeFolder);
                    
                    if (!loaded) {
                        console.error(`Failed to load executor { eventType: '${typeFolder}', service: '${serviceName}', name: '${event.name}' }`);
                    } else {
                        console.info(`Loaded executor { eventType: '${typeFolder}', service: '${serviceName}', name: '${event.name}' }`);
                    }
                }
            }
            console.info("Preloaded executors", {count: this.executorCache.size});
        } catch (error) {
            console.error("Failed to preload executors", error);
        }
    }
}