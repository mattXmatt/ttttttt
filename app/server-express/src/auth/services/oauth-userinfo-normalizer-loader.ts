import path from "path";
import { OAuthUserInfo } from "../interfaces/auth.interfaces";
import { env } from "../../env";

// Dynamically loads provider-specific user info normalizers

export class OAuthUserInfoNormalizerLoader
{
    private static normalizerCache: Map<string, any> = new Map();

    // provider: "google", "github", "spotify"
    // userData: raw user data from provider
    // returns: normalized user info

    static async normalize(provider: string, userData: any): Promise<OAuthUserInfo>
    {
        try {
            const normalizer = await this.loadNormalizer(provider);

            if (!normalizer) {
                console.warn("No OAuth user info normalizer found, using raw data", {name: provider});
                return this.fallbackNormalization(provider, userData);
            }

            return normalizer.normalize(userData);
        } catch (error) {
            console.error(error, "Error normalizing OAuth user info foudn", {name: provider});
            return this.fallbackNormalization(provider, userData);
        }
    }

    // Load OAuth user info normalizer from providers folder

    // provider: "google", "github"
    // return: normalizer instance or null

    // Example paths:
    // - providers/google/oauth-userinfo-normalizer.ts
    // - providers/github/oauth-userinfo-normalizer.ts

    private static async loadNormalizer(provider: string): Promise<any>
    {
        if (this.normalizerCache.has(provider))
            return this.normalizerCache.get(provider);

        try {
            const normalizerPath = path.join(
                env.CONFIG_DIR,
                "providers",
                provider,
                "oauth-userinfo-normalizer.js"
            );

            const module = await import(normalizerPath);
            const normalizer = module.default;

            if (!normalizer || typeof normalizer.normalize !== "function") {
                console.warn("Invalid OAuth user info normalizer", {path: normalizerPath});
                return null;
            }

            this.normalizerCache.set(provider, normalizer);

            console.info("Loaded OAuth user info normalizer", {name: provider});

            return normalizer;
        } catch (error) {
            console.info("No OAuth user info normalizer found (okay if provider doesn't support AUTH)", {name: provider, err: error});
            return null;
        }
    }

    private static fallbackNormalization(provider: string, userData: any): OAuthUserInfo
    {
        return {
            id: userData.id?.toString() || userData.sub?.toString() || "unknown",
            email: userData.email || undefined,
            name: userData.name || userData.username || userData.login || "Unknown",
            firstName: userData.given_name || userData.first_name || undefined,
            lastName: userData.family_name || userData.last_name || undefined,
            avatar: userData.picture || userData.avatar || userData.avatar_url || undefined,
            provider,
        };
    }

    static clearCache(): void
    {
        this.normalizerCache.clear();
        console.info("OAuth user info normalizer cache cleared");
    }

    static async preloadNormalizers(): Promise<void>
    {
        console.info("Preloading OAuth user info normalizers...");

        const { ConfigLoaderService } = await import("../../config/config-loader.service");
        const providersResponse = await ConfigLoaderService.getAllProviders();

        if (!providersResponse || !providersResponse.success || !Array.isArray(providersResponse.result)) {
            console.error("Failed to get providers for OAuth user info normalizers");
            return;
        }

        const oauthProviders = (providersResponse.result as any[]).filter((p: any) => p.requiresOAuth);

        for (const provider of oauthProviders)
            await this.loadNormalizer(provider.name);

        console.info("Preloaded OAuth user info normalizers", {count: this.normalizerCache.size});
    }
}
