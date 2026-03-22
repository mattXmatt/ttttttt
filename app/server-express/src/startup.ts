import { SqlSyncService } from "./config/sql-sync.service";
import { ConfigLoaderService } from "./config/config-loader.service";
import { initializeOAuthProviders } from "./auth/config/oauth-providers.config";
import { executionEngine } from "./execution/execution-engine.service";
import { Executor } from "./execution/executor";
import { WebhookNormalizerLoader } from "./webhook/webhook-normalizer-loader";
import { OAuthUserInfoNormalizerLoader } from "./auth/services/oauth-userinfo-normalizer-loader";

// handle the start of the AREA system
export class StartupService
{
    private static initialized = false;

    static async initialize(): Promise<void>
    {
        if (this.initialized) {
            console.warn("AREA system already initialized");
            return;
        }

        console.info("Initializing AREA system...");

        try {
            console.info("Loading configurations from SQL scripts and syncing to database...");
            await SqlSyncService.syncAll();

            console.info("Loading pre-built applets from JSON and syncing to database...");
            await (ConfigLoaderService as any).loadPrebuiltApplets();

            console.info("Initializing OAuth providers...");
            await initializeOAuthProviders();

            console.info("Preloading OAuth user info normalizers...");
            await OAuthUserInfoNormalizerLoader.preloadNormalizers();

            console.info("Preloading executors...");
            await Executor.preloadExecutors();

            console.info("Preloading webhook normalizers...");
            await WebhookNormalizerLoader.preloadNormalizers();

            console.info("Starting execution engine...");
            this.startExecutionEngine();

            this.initialized = true;
            console.info("AREA system initialized, all systems online");
        } catch (error) {
            console.error(error, "Failed to initialize AREA system:");
            throw error;
        }
    }


    private static startExecutionEngine(): void
    {
        executionEngine.start().catch((error) => {
            console.error(error, "Execution engine crashed:");
        });

        process.on("SIGINT", () => {
            console.info("\nShutting down execution engine...");
            executionEngine.stop();
            process.exit(0);
        });

        process.on("SIGTERM", () => {
            console.info("\nShutting down execution engine...");
            executionEngine.stop();
            process.exit(0);
        });
    }

    static async reload(): Promise<void>
    {
        console.info("Reloading configurations...");
        await SqlSyncService.syncAll();
        await initializeOAuthProviders();
        console.info("Configurations reloaded");
    }
}