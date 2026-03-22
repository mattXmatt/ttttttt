import { OAuthProvider } from "../interfaces/auth.interfaces";
import { env } from "../../env"
import { ConfigLoaderService } from "../../config/config-loader.service";
import {Provider} from "@prisma/client";
import {ProviderDto} from "../../provider/provider.interface";

async function buildOAuthProviders(): Promise<Record<string, OAuthProvider>>
{
    const providers: Record<string, OAuthProvider> = {};

    const providerConfigsResponse = await ConfigLoaderService.getAllProviders();

    if (!providerConfigsResponse || !providerConfigsResponse.success || !Array.isArray(providerConfigsResponse.result)) {
        console.error("Failed to get providers for OAuth configuration");
        return providers;
    }

    for (const config of providerConfigsResponse.result as ProviderDto[]) {
        if (!config.requiresOAuth)
            continue;
        const clientIdKey = `${config.name.toUpperCase()}_CLIENT_ID`;
        const clientSecretKey = `${config.name.toUpperCase()}_CLIENT_SECRET`;

        const clientId = process.env[clientIdKey];
        const clientSecret = process.env[clientSecretKey];

        if (!clientId || !clientSecret) {
            console.warn("OAuth credentials missing", {name: config.name, cIdKey: clientIdKey, cSecretKey: clientSecretKey});
            continue;
        }
        providers[config.name] = {
            id: config.id,
            name: config.name,
            authorizationUrl: config.authorizationUrl!,
            tokenUrl: config.tokenUrl!,
            userInfoUrl: config.userInfoUrl!,
            clientId,
            clientSecret,
            scope: config.defaultScope || [],
            redirectUri: `${env.APP_URL}/auth/${config.name}/callback`,
            params: config.oauthParams ?? undefined,
        };
    }
    return providers;
}

let OAUTH_PROVIDERS: Record<string, OAuthProvider> | null = null;

export async function initializeOAuthProviders(): Promise<void>
{
    if (OAUTH_PROVIDERS)
        return;

    OAUTH_PROVIDERS = await buildOAuthProviders();

    console.info("Initialized Oauth providers", {count: Object.keys(OAUTH_PROVIDERS).length});
}

export function getProvider(providerId: string): OAuthProvider
{
    if (!OAUTH_PROVIDERS)
        throw new Error("OAuth providers not initialized. Call initializeOAuthProviders() first.");
    // console.log("Providers ", OAUTH_PROVIDERS);
    console.log(`Provider ID: ${providerId}`);
    console.log(`Result: ${OAUTH_PROVIDERS[providerId]}`);
    const provider = OAUTH_PROVIDERS[providerId];
    if (!provider)
        throw new Error(`Unsupported OAuth provider: ${providerId}`);
    return provider;
}

export function getAllOAuthProviders(): Record<string, OAuthProvider>
{
    if (!OAUTH_PROVIDERS)
        throw new Error("OAuth providers not initialized. Call initializeOAuthProviders() first.");
    return OAUTH_PROVIDERS;
}
