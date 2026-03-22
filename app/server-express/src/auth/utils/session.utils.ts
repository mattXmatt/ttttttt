import jwt from 'jsonwebtoken';
import { prisma } from "../../config/prisma";
import { AuthSession } from "../interfaces/auth.interfaces";
import { env } from '../../env';

const JWT_SECRET = env.JWT_SECRET;
if (!JWT_SECRET) {
    console.warn("JWT_SECRET environment variable not set. Using default secret. THIS IS NOT SECURE FOR PRODUCTION.");
}

const SESSIONS_DURATION = '30d';

export const SessionUtils = {
    create: async (userId: string): Promise<string> => {
        const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: SESSIONS_DURATION });
        return token;
    },

    validate: async (sessionToken: string): Promise<AuthSession | null> => {
        try {
            const decoded = jwt.verify(sessionToken, JWT_SECRET) as { userId: string, iat: number, exp: number };
            if (!decoded.userId) {
                return null;
            }

            const user = await prisma.user.findUnique({
                where: { id: decoded.userId },
            });

            if (!user) {
                return null;
            }

            return {
                id: sessionToken,
                userId: user.id,
                expiresAt: new Date(decoded.exp * 1000),
                user: {
                    id: user.id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email ?? undefined,
                },
            };
        } catch (error) {
            return null;
        }
    },

    delete: async (sessionToken: string): Promise<boolean> => {
        // With JWT, logout is handled client-side by discarding the token.
        // This function can be a no-op.
        return true;
    },

    deleteAllForUser: async (userId: string): Promise<void> => {
        // No-op for JWT implementation
    },
};