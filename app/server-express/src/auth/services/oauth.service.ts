import { getProvider } from "../config/oauth-providers.config";
import { OAuthStateUtils } from "../utils/oauth-state.utils";
import { OAuthTokenService } from "../services/oauth-token.service";
import { OAuthUserInfoService } from "../services/oauth-userinfo.service";
import { OAuthUserService } from "../services/oauth-user.service";
import {OauthConnectionRepository} from "../oauth.repository";
import { AuthResponse,
    CreateOAuthConnectionDto,
    OAuthConnectionDto,
    UpdateOAuthConnectionDto,
    OAuthConnectionResponseDto
} from "../interfaces/auth.interfaces";

export class OAuthService {

    private oauthRepository: OauthConnectionRepository;

    constructor() {
        this.oauthRepository = new OauthConnectionRepository();
    }

    async generateAuthUrl(provider: string, redirectUrl?: string, userId?: string): Promise<string> {
        const oauthProvider = getProvider(provider);
        const state = OAuthStateUtils.generate(provider, redirectUrl, "AUTH", undefined, userId);

        const authUrl = new URL(oauthProvider.authorizationUrl);

        authUrl.searchParams.set("client_id", oauthProvider.clientId);
        authUrl.searchParams.set("redirect_uri", oauthProvider.redirectUri);
        authUrl.searchParams.set("scope", oauthProvider.scope.join(" "));
        authUrl.searchParams.set("response_type", "code");
        authUrl.searchParams.set("state", state);

        if (oauthProvider.params) {
            Object.entries(oauthProvider.params).forEach(([key, value]) => {
                authUrl.searchParams.set(key, value);
            });
        }

        return authUrl.toString();
    }

    async handleCallback(provider: string, code: string, state: string, userId?: string): Promise<AuthResponse> {
        const stateData = OAuthStateUtils.validate(state, provider);
        const effectiveUserId = userId || stateData.userId;
        const oauthProvider = getProvider(provider);
        const tokens = await OAuthTokenService.exchange(oauthProvider, code);
        const userInfo = await OAuthUserInfoService.fetch(oauthProvider, tokens.access_token);
        const result = await OAuthUserService.authenticate(provider, userInfo, tokens, effectiveUserId);
        result.redirectUrl = stateData.redirectUrl;
        return result;
    }

    async createOauthConnection(data: CreateOAuthConnectionDto, userId: string): Promise<OAuthConnectionResponseDto> {
        try {
            if (data.userId !== userId) {
                return { success: false, message: "Forbidden: You can only create connections for yourself." };
            }

            const newConnection: OAuthConnectionDto = await this.oauthRepository.createOauthConnection(data);
            return { success: true, result: newConnection };
        } catch (error: any) {
            console.error("Error on create OauthConnection service: ", error);
            return { success: false, message: "Failed to create connection" };
        }
    }

    async updateOauthConnection(id: string, data: UpdateOAuthConnectionDto, userId: string): Promise<OAuthConnectionResponseDto> {
        try {
            const connectionToUpdate: OAuthConnectionDto | null = await this.oauthRepository.getOauthConnectionById(id);
            if (!connectionToUpdate) {
                return { success: false, message: "Connection not found." };
            }

            if (connectionToUpdate.userId !== userId) {
                return { success: false, message: "Forbidden: wrong rights to update this connection" };
            }

            const updatedConnection: OAuthConnectionDto = await this.oauthRepository.updateOauthConnection(id, data);
            return { success: true, result: updatedConnection };
        } catch (error: any) {
            console.error("Error on update OauthConnection service: ", error);
            return { success: false, message: "Failed to update connection" };
        }
    }

    async deleteOauthConnection(id: string, userId: string): Promise<OAuthConnectionResponseDto> {
        try {
            const existingConnection: OAuthConnectionDto | null = await this.oauthRepository.getOauthConnectionById(id);
            if (!existingConnection) {
                return { success: false, message: "Connection not found." };
            }

            if (existingConnection.userId !== userId) {
                return { success: false, message: "Forbidden: wrong rights to delete this connection" };
            }

            const deletedConnection = await this.oauthRepository.deleteOauthConnection(id);
            return { success: true, result: deletedConnection };
        } catch (error: any) {
            console.error("Error on delete OauthConnection service: ", error);
            return { success: false, message: "Failed to delete connection" };
        }
    }

    async getOauthConnectionByProvider(provider: string, userId: string): Promise<OAuthConnectionResponseDto> {
        try {
            const connection: OAuthConnectionDto | null = await this.oauthRepository.getOauthConnectionByProvider(userId, provider);

            if (!connection) {
                return { success: false, message: "Connection not found." };
            }
            if (connection.userId !== userId) {
                return { success: false, message: "Forbidden: You do not have access to this connection." };
            }
            return { success: true, result: connection };
        } catch (error: any) {
            console.error("Error on get connection by id service: ", error);
            return { success: false, message: "Failed to get connection" };
        }
    }

    async getOauthConnectionsByUserId(userId: string): Promise<OAuthConnectionResponseDto> {
        try {
            const connections: OAuthConnectionDto[] = await this.oauthRepository.getOauthConnectionsByUserId(userId);

            return { success: true, result: connections };
        } catch (error: any) {
            console.error("Error on get connections by user service: ", error);
            return { success: false, message: "Failed to get connections for user" };
        }
    }
}
