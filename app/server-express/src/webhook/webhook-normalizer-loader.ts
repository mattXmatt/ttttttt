import path from "path";
import { ConfigLoaderService } from "../config/config-loader.service";
import { env } from "../env"

// Dynamically loads webhook normalizers from providers/ folder
export class WebhookNormalizerLoader
{
    private static normalizerCache: Map<string, any> = new Map();

    // Normalize webhook payload using service-specific normalizer

    // serviceId: "github", "discord", "spotify"
    // event: "push", "message", "start_music"
    // payload: raw webhook payload
    // return: normalized data

    static async normalize(serviceId: string, event: string, payload: any):
        Promise<Record<string, any>>
    {
        try {
            const normalizer = await this.loadNormalizer(serviceId);

            if (!normalizer) {
                console.warn("No normalizer found, returning raw payload", {serviceName: serviceId});
                return payload;
            }
            return normalizer.normalize(event, payload);
        } catch (error) {
            console.error(error, "Error normalizing webhook", {serviceName: serviceId, eventName: event});
            return payload;
        }
    }

    // Dynamically load webhook normalizer from providers folder

    // serviceId: "github", "discord", "google_youtube"
    // eeturn: Normalizer instance or null

    // Example paths:
    // - providers/github/github/webhook-normalizer.ts
    // - providers/discord/discord/webhook-normalizer.ts
    // - providers/google/youtube/webhook-normalizer.ts

    private static async loadNormalizer(serviceId: string): Promise<any>
    {
        if (this.normalizerCache.has(serviceId))
            return this.normalizerCache.get(serviceId);

        try {
            const parts = serviceId.split("_");
            const provider = parts[0];
            const service = parts.length > 1 ? parts.slice(1).join("_") : parts[0];

            const normalizerPath = path.join(
                env.CONFIG_DIR,
                "providers",
                provider,
                service,
                "webhook-normalizer.js"
            );

            const module = await import(normalizerPath);
            const normalizer = module.default;

            if (!normalizer || typeof normalizer.normalize !== "function") {
                console.warn("Invalid normalizer, must export default with normalize() method", {path: normalizerPath});
                return null;
            }

            this.normalizerCache.set(serviceId, normalizer);
            console.info("Loaded webhook normalizer", {serviceName: serviceId});

            return normalizer;
        } catch (error) {
            console.info("No webhook normalizer, this is fine if the service doesn't use webhooks", {serviceName: serviceId});
            return null;
        }
    }

    static clearCache(): void
    {
        this.normalizerCache.clear();
        console.info("Webhook normalizer cache cleared");
    }

    static async preloadNormalizers(): Promise<void>
    {
        console.info("Preloading webhook normalizers...");

        const servicesResponse = await ConfigLoaderService.getAllServices();

        if (!servicesResponse || !servicesResponse.success || !Array.isArray(servicesResponse.result)) {
            console.error("Failed to get services for webhook normalizers");
            return;
        }

        const webhookServices = (servicesResponse.result as any[]).filter((service: any) => service.supportWebhooks);

        console.info("Found services with webhook support", {count: webhookServices.length});

        for (const service of webhookServices)
            await this.loadNormalizer(service.name);
        console.info("Preloaded webhook normalizers", {count: this.normalizerCache.size});
    }
}
