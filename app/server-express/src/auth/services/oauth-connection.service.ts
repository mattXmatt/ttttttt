import { OAuthServiceConnectionResponse, OAuthTokenResponse } from "../interfaces/auth.interfaces";
import { getProvider } from "../config/oauth-providers.config";
import { OAuthStateUtils } from "../utils/oauth-state.utils";
import { OAuthTokenService } from "./oauth-token.service";
import { OAuthUserInfoService } from "./oauth-userinfo.service";
import { prisma } from "../../config/prisma"
import { ConfigLoaderService } from "../../config/config-loader.service";
import { OauthConnectionRepository } from "../oauth.repository";
import { Provider } from "@prisma/client";

export class OAuthServiceConnectionService
{
    private static repository = new OauthConnectionRepository();

    static async generateServiceAuthUrl(_userId: string, serviceId: string, redirectUrl?: string): Promise<string>
    {
        const serviceConfig = await prisma.service.findUnique({where: {id: serviceId}});
        if (!serviceConfig)
            throw new Error(`Service not found: ${serviceId}`);

        if (!serviceConfig.isWebhook) // A simple check, might need to be adapted based on real logic
            throw new Error(`Service does not require OAuth: ${serviceId}`);

        const provider = await prisma.provider.findUnique({where: {id: serviceConfig.providerId}});
        if (!provider || !provider.oauthProvider)
            throw new Error(`Service does not have OAuth provider configured: ${serviceId}`);

        const oauthProvider = getProvider(provider.oauthProvider);
        const state = OAuthStateUtils.generate(
            provider.oauthProvider,
            redirectUrl,
            "SERVICE",
            serviceId
        );
        const authUrl = new URL(provider.authorizationUrl || oauthProvider.authorizationUrl);

        authUrl.searchParams.set("client_id", oauthProvider.clientId);
        authUrl.searchParams.set("redirect_uri", `${oauthProvider.redirectUri}?service=${serviceId}`);
        authUrl.searchParams.set("scope", provider.defaultScope?.join(" ") || oauthProvider.scope.join(" "));
        authUrl.searchParams.set("response_type", "code");
        authUrl.searchParams.set("state", state);

        if (oauthProvider.params) {
            Object.entries(oauthProvider.params).forEach(([key, value]) => {
                authUrl.searchParams.set(key, value);
            });
        }

        return authUrl.toString();
    }

    static async handleServiceCallback(
        userId: string,
        providerName: string,
        serviceId: string,
        code: string,
        state: string
    ): Promise<OAuthServiceConnectionResponse>
    {
        try {
            const stateData = OAuthStateUtils.validate(state, providerName);

            if (stateData.type !== "SERVICE" || stateData.serviceId !== serviceId)
                throw new Error("Invalid state for service connection");

            const serviceConfig = await prisma.service.findUnique({where: {id: serviceId}});
            if (!serviceConfig)
                throw new Error(`Service not found: ${serviceId}`);

            const oauthProvider = getProvider(providerName);
            const tokens = await OAuthTokenService.exchange(oauthProvider, code);
            const userInfo = await OAuthUserInfoService.fetch(oauthProvider, tokens.access_token);
            const dbProvider = await prisma.provider.findUnique({
                where: { name: providerName },
            });
            if (!dbProvider)
                throw new Error(`Provider not found in database: ${providerName}`);

            const existingConnection = await prisma.oAuthConnection.findFirst({
                where: {
                    userId,
                    providerId: dbProvider.id,
                    providerUserId: userInfo.id,
                    serviceId: serviceId,
                },
            });

            let connection;

            const scope = typeof tokens.scope === 'string' ? tokens.scope.split(' ') : tokens.scope;

            if (existingConnection) {
                connection = await this.repository.updateOauthConnection(existingConnection.id, {
                        accessToken: tokens.access_token,
                        refreshToken: tokens.refresh_token,
                        expiresAt: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000) : undefined,
                        scope: scope,
                    },
                );
            } else {
                connection = await this.repository.createOauthConnection({
                    userId: userId,
                    providerId: dbProvider.id,
                    serviceId: serviceId,
                    providerUserId: userInfo.id,
                    accessToken: tokens.access_token,
                    refreshToken: tokens.refresh_token,
                    expiresAt: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000) : undefined,
                    scope: scope,
                });
            }

            return {
                success: true,
                connection: {
                    id: connection.id,
                    provider: providerName,
                    serviceId: serviceId
                },
                redirectUrl: stateData.redirectUrl,
            };
        } catch (error) {
            return {
                success: false,
                message: error instanceof Error ? error.message : "Service connection failed",
            };
        }
    }

    static async getUserConnections(userId: string)
    {
        return this.repository.getOauthConnectionsByUserId(userId);
    }

    static async getUserServiceConnections(userId: string, serviceId: string)
    {
        const connections = await prisma.oAuthConnection.findMany({
            where: {
                userId,
                serviceId: serviceId,
            }
        });

        return connections;
    }

    static async disconnectService(userId: string, connectionId: string)
    {
        const connection = await this.repository.getOauthConnectionById(connectionId);

        if (!connection || connection.userId !== userId)
            throw new Error("Connection not found or unauthorized");

        if (!connection.serviceId)
            throw new Error("Can only disconnect SERVICE connections (connection must have a serviceId)");

        const activeApplets = await prisma.appletStep.findMany({
            where: {
                connectionId,
                applet: {
                    isActive: true,
                },
            },
        });

        if (activeApplets.length > 0) {
            throw new Error(`Cannot disconnect: Connection is used in ${activeApplets.length} active applet(s)`);
        }

        return this.repository.deleteOauthConnection(connectionId);
    }

    static async refreshConnection(connectionId: string)
    {
        const connection = await this.repository.getOauthConnectionById(connectionId);

        if (!connection)
            throw new Error("Connection not found");
        if (!connection.refreshToken)
            throw new Error("no refresh token available");

        const provider = await prisma.provider.findUnique({where: {id: connection.providerId}});
        if (!provider || !provider.oauthProvider)
            throw new Error("Provider not found");

        const oauthProvider = getProvider(provider.oauthProvider);

        const tokenRequestBody = new URLSearchParams({
            client_id: oauthProvider.clientId,
            client_secret: oauthProvider.clientSecret,
            refresh_token: connection.refreshToken,
            grant_type: "refresh_token",
        });
        const response = await fetch(oauthProvider.tokenUrl || '', {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Accept: "application/json",
            },
            body: tokenRequestBody,
        });

        if (!response.ok)
            throw new Error(`Token refresh failed: ${response.status}`);

        const tokens = await response.json() as OAuthTokenResponse;

        return this.repository.updateOauthConnection(connectionId, {
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token || connection.refreshToken,
            expiresAt: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000) : undefined,
        });
    }
}
