import { prisma } from "../../config/prisma"
import { SessionUtils } from "../utils/session.utils";
import { OAuthUserInfo, OAuthTokenResponse, AuthResponse } from "../interfaces/auth.interfaces";
import { PendingOAuthService } from "./pending-oauth.service";
import { OauthConnectionRepository } from "../oauth.repository";
import { UserRepository } from "../../user/user.repository";

export const OAuthUserService = {
  repository: new OauthConnectionRepository(),
  userRepository: new UserRepository(),

  async findOAuthAccount(providerId: string, providerUserId: string) {
    const connection = await prisma.oAuthConnection.findFirst({
      where: {
        providerId,
        providerUserId,
      },
      include: { user: true },
    });
    return connection;
  },

  async updateTokens(connectionId: string, tokens: OAuthTokenResponse): Promise<void> {
    const scope = Array.isArray(tokens.scope)
      ? tokens.scope
      : tokens.scope
      ? tokens.scope.split(" ")
      : [];

    await this.repository.updateOauthConnection(connectionId, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : undefined,
      scope: scope,
    });
  },

  async _resolveProviderId(providerNameOrId: string): Promise<string> {
    if (providerNameOrId.match(/^[0-9a-z]{25,}$/i)) {
      return providerNameOrId;
    }

    const provider = await prisma.provider.findUnique({
      where: { name: providerNameOrId.toLowerCase() },
    });

    if (!provider) {
      throw new Error(`Provider '${providerNameOrId}' not found in database.`);
    }

    return provider.id;
  },

  async linkAccount(
    userId: string,
    providerUUID: string,
    userInfo: OAuthUserInfo,
    tokens: OAuthTokenResponse
  ): Promise<void> {
    const existing = await prisma.oAuthConnection.findFirst({
      where: {
        userId,
        providerId: providerUUID,
        providerUserId: userInfo.id,
      },
    });

    const scope = Array.isArray(tokens.scope)
      ? tokens.scope
      : tokens.scope
      ? tokens.scope.split(" ")
      : [];

    const tokenData = {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000)
        : undefined,
      scope,
    };

    if (existing) {
      await this.repository.updateOauthConnection(existing.id, tokenData);
    } else {
      await this.repository.createOauthConnection({
        userId,
        providerId: providerUUID,
        providerUserId: userInfo.id,
        ...tokenData,
        providerUsername: userInfo.name,
        providerEmail: userInfo.email,
        providerAvatarUrl: userInfo.avatar,
      });
    }
  },

  async createUser(
    providerNameOrId: string,
    userInfo: OAuthUserInfo,
    tokens: OAuthTokenResponse
  ) {
    const providerId = await this._resolveProviderId(providerNameOrId);

    const scope = Array.isArray(tokens.scope)
      ? tokens.scope
      : tokens.scope
      ? tokens.scope.split(" ")
      : [];

    let mail = userInfo.email ? userInfo.email : "";

    return prisma.user.create({
      data: {
        firstName: userInfo.firstName ?? undefined,
        lastName: userInfo.lastName ?? undefined,
        email: mail,
        password: "",
        isVerified: true,
        connections: {
          create: {
            providerId: providerId,
            providerUserId: userInfo.id,
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token,
            expiresAt: tokens.expires_in
              ? new Date(Date.now() + tokens.expires_in * 1000)
              : undefined,
            scope: scope,
            providerUsername: userInfo.name,
            providerEmail: userInfo.email,
            providerAvatarUrl: userInfo.avatar,
          },
        },
      },
    });
  },

  async authenticate(
    providerName: string,
    userInfo: OAuthUserInfo,
    tokens: OAuthTokenResponse,
    userId?: string
  ): Promise<AuthResponse> {
    try {
      const providerId = await this._resolveProviderId(providerName);

      const existingOAuthConnection = await this.findOAuthAccount(
        providerId,
        userInfo.id
      );

      if (userId) {
        if (existingOAuthConnection) {
          await this.updateTokens(existingOAuthConnection.id, tokens);
          return {
            success: true,
            message: "Account already linked. Tokens refreshed.",
          };
        } else {
          await this.linkAccount(userId, providerId, userInfo, tokens);
          return {
            success: true,
            message: `Successfully linked ${userInfo.provider || providerName} account.`,
          };
        }
      }

      let user;

      if (existingOAuthConnection) {
        await this.updateTokens(existingOAuthConnection.id, tokens);
        user = existingOAuthConnection.user;
      } else {
        if (!userInfo.email) {
          userInfo.email = `${userInfo.firstName}@${providerName}`;
        }
        let existingUser = await this.userRepository.getUserByEmail(userInfo.email);

        if (existingUser) {
          await this.linkAccount(existingUser.id, providerId, userInfo, tokens);

          const fullUser = await this.userRepository.getFullUserByEmail(userInfo.email);
          if (!fullUser) throw new Error("Failed to fetch user after linking");
          user = fullUser;
        } else {
          user = await this.createUser(providerId, userInfo, tokens);
        }
      }

      const sessionToken = await SessionUtils.create(user.id);

      return {
        success: true,
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email ?? undefined,
        },
        sessionToken,
      };
    } catch (error) {
      console.error("Authentication error:", error);
      return {
        success: false,
        message: error instanceof Error ? error.message : "Authentication failed",
      };
    }
  },

  async completeEmailVerification(
    pendingId: string,
    email: string
  ): Promise<AuthResponse> {
    try {
      const pendingData = await PendingOAuthService.getPendingConnection(pendingId);
      if (!pendingData) {
        return {
          success: false,
          message: "Pending OAuth connection not found or expired.",
        };
      }

      const { userInfo, tokens } = pendingData;
      userInfo.email = email;

      // Résolution du provider (nom -> UUID)
      const providerId = await this._resolveProviderId(userInfo.provider);

      // Check double compte
      const existingOAuthConnection = await this.findOAuthAccount(
        providerId,
        userInfo.id
      );

      if (existingOAuthConnection) {
        await this.updateTokens(existingOAuthConnection.id, tokens);
        await PendingOAuthService.deletePendingConnection(pendingId);

        const sessionToken = await SessionUtils.create(existingOAuthConnection.userId);
        const user = existingOAuthConnection.user;

        return {
          success: true,
          user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email ?? undefined,
          },
          sessionToken,
        };
      }

      let existingUser = await this.userRepository.getUserByEmail(email);
      let user;

      if (existingUser) {
        await this.linkAccount(existingUser.id, providerId, userInfo, tokens);
        const fullUser = await this.userRepository.getFullUserByEmail(email);
        if (!fullUser) throw new Error("Failed to fetch user after linking");
        user = fullUser;
      } else {
        user = await this.createUser(providerId, userInfo, tokens);
      }

      await PendingOAuthService.deletePendingConnection(pendingId);
      const sessionToken = await SessionUtils.create(user.id);

      return {
        success: true,
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email ?? undefined,
        },
        sessionToken,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Email verification failed",
      };
    }
  },
};
