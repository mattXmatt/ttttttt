import { OAuthUserInfo, OAuthTokenResponse } from "../interfaces/auth.interfaces";
import { randomBytes } from "crypto";

export interface PendingOAuthData {
    id: string;
    provider: string;
    providerAccountId: string;
    userInfo: OAuthUserInfo;
}

interface PendingConnection {
    id: string;
    userInfo: OAuthUserInfo;
    tokens: OAuthTokenResponse;
    expiresAt: Date;
}

const pendingConnections = new Map<string, PendingConnection>();

export class PendingOAuthService {
    private static PENDING_EXPIRY_MINUTES = 15;

    static async createPendingConnection(
        userInfo: OAuthUserInfo,
        tokens: OAuthTokenResponse
    ): Promise<string> {
        const id = randomBytes(16).toString('hex');
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + this.PENDING_EXPIRY_MINUTES);

        pendingConnections.set(id, {
            id,
            userInfo,
            tokens,
            expiresAt
        });

        return id;
    }

    static async getPendingConnection(pendingId: string): Promise<{
        userInfo: OAuthUserInfo;
        tokens: OAuthTokenResponse;
    } | null> {
        const pending = pendingConnections.get(pendingId);

        if (!pending) {
            return null;
        }

        if (pending.expiresAt < new Date()) {
            pendingConnections.delete(pendingId);
            return null;
        }

        return { userInfo: pending.userInfo, tokens: pending.tokens };
    }

    static async deletePendingConnection(pendingId: string): Promise<void> {
        pendingConnections.delete(pendingId);
    }

    static async cleanExpiredPending(): Promise<void> {
        const now = new Date();
        for (const [id, pending] of pendingConnections.entries()) {
            if (pending.expiresAt < now) {
                pendingConnections.delete(id);
            }
        }
    }
}

