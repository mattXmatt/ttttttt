/**
 * OAuth User Service Tests
 * Tests for OAuth authentication, account linking, and token management
 */

import { prisma } from '../../../src/config/prisma';
import { OAuthUserService } from '../../../src/auth/services/oauth-user.service';
import { SessionUtils } from '../../../src/auth/utils/session.utils';
import { PendingOAuthService } from '../../../src/auth/services/pending-oauth.service';

// Mock dependencies
jest.mock('../../../src/config/prisma', () => ({
    prisma: {
        oAuthConnection: {
            findFirst: jest.fn(),
            update: jest.fn(),
            create: jest.fn(),
        },
        user: {
            create: jest.fn(),
            findUnique: jest.fn(),
        },
    },
}));

jest.mock('../../../src/auth/utils/session.utils');
jest.mock('../../../src/auth/services/pending-oauth.service');

describe('OAuthUserService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('findOAuthAccount', () => {
        test('should find existing OAuth account', async () => {
            const mockConnection = {
                id: 'conn-123',
                userId: 1,
                provider: 'google',
                providerAccountId: 'google-123',
                type: 'AUTH',
                user: { id: 1, email: 'test@example.com' },
            };

            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(mockConnection);

            const result = await OAuthUserService.findOAuthAccount('google', 'google-123');

            expect(result).toEqual(mockConnection);
            expect(prisma.oAuthConnection.findFirst).toHaveBeenCalledWith({
                where: {
                    provider: 'google',
                    providerAccountId: 'google-123',
                    type: 'AUTH',
                },
                include: { user: true },
            });
        });

        test('should return null when account not found', async () => {
            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(null);

            const result = await OAuthUserService.findOAuthAccount('github', 'github-456');

            expect(result).toBeNull();
        });
    });

    describe('updateTokens', () => {
        test('should update OAuth tokens successfully', async () => {
            const connectionId = 'conn-123';
            const tokens = {
                access_token: 'new-access-token',
                refresh_token: 'new-refresh-token',
                expires_in: 3600,
                token_type: 'Bearer',
                scope: 'read write',
                id_token: 'id-token-123',
            };

            await OAuthUserService.updateTokens(connectionId, tokens);

            expect(prisma.oAuthConnection.update).toHaveBeenCalledWith({
                where: { id: connectionId },
                data: expect.objectContaining({
                    accessToken: 'new-access-token',
                    refreshToken: 'new-refresh-token',
                    tokenType: 'Bearer',
                    scope: 'read write',
                    idToken: 'id-token-123',
                }),
            });
        });

        test('should handle tokens without refresh token', async () => {
            const tokens = {
                access_token: 'access-only',
                expires_in: 3600,
            };

            await OAuthUserService.updateTokens('conn-456', tokens);

            expect(prisma.oAuthConnection.update).toHaveBeenCalledWith({
                where: { id: 'conn-456' },
                data: expect.objectContaining({
                    accessToken: 'access-only',
                    refreshToken: undefined,
                }),
            });
        });
    });

    describe('linkAccount', () => {
        test('should update existing connection (idempotent behavior)', async () => {
            const existingConnection = {
                id: 'conn-existing',
                userId: 1,
                provider: 'google',
                providerAccountId: 'google-123',
                type: 'AUTH',
            };

            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(existingConnection);

            const userInfo = {
                provider: 'google',
                id: 'google-123',
                email: 'test@example.com',
                firstName: 'John',
                lastName: 'Doe',
            };

            const tokens = {
                access_token: 'new-token',
                refresh_token: 'new-refresh',
                expires_in: 3600,
            };

            await OAuthUserService.linkAccount(1, userInfo, tokens);

            expect(prisma.oAuthConnection.findFirst).toHaveBeenCalledWith({
                where: {
                    userId: 1,
                    provider: 'google',
                    providerAccountId: 'google-123',
                    type: 'AUTH',
                },
            });

            expect(prisma.oAuthConnection.update).toHaveBeenCalledWith({
                where: { id: 'conn-existing' },
                data: expect.objectContaining({
                    accessToken: 'new-token',
                    refreshToken: 'new-refresh',
                    isActive: true,
                }),
            });

            expect(prisma.oAuthConnection.create).not.toHaveBeenCalled();
        });

        test('should create new connection when none exists', async () => {
            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(null);

            const userInfo = {
                provider: 'github',
                id: 'github-456',
                email: 'dev@example.com',
                firstName: 'Jane',
                lastName: 'Smith',
            };

            const tokens = {
                access_token: 'github-token',
                expires_in: 7200,
            };

            await OAuthUserService.linkAccount(2, userInfo, tokens);

            expect(prisma.oAuthConnection.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    userId: 2,
                    provider: 'github',
                    providerAccountId: 'github-456',
                    type: 'AUTH',
                    accessToken: 'github-token',
                    isActive: true,
                }),
            });

            expect(prisma.oAuthConnection.update).not.toHaveBeenCalled();
        });
    });

    describe('createUser', () => {
        test('should create user with OAuth connection', async () => {
            const userInfo = {
                provider: 'google',
                id: 'google-789',
                email: 'newuser@example.com',
                firstName: 'New',
                lastName: 'User',
            };

            const tokens = {
                access_token: 'user-token',
                refresh_token: 'user-refresh',
                expires_in: 3600,
            };

            const mockCreatedUser = {
                id: 3,
                name: 'New',
                surname: 'User',
                email: 'newuser@example.com',
            };

            (prisma.user.create as jest.Mock).mockResolvedValue(mockCreatedUser);

            const result = await OAuthUserService.createUser(userInfo, tokens);

            expect(result).toEqual(mockCreatedUser);
            expect(prisma.user.create).toHaveBeenCalledWith({
                data: {
                    name: 'New',
                    surname: 'User',
                    email: 'newuser@example.com',
                    oAuthConnections: {
                        create: expect.objectContaining({
                            provider: 'google',
                            providerAccountId: 'google-789',
                            type: 'AUTH',
                            accessToken: 'user-token',
                        }),
                    },
                },
            });
        });

        test('should use "Unknown" for missing name fields', async () => {
            const userInfo = {
                provider: 'twitter',
                id: 'twitter-123',
                email: 'twitter@example.com',
            };

            const tokens = { access_token: 'token' };

            await OAuthUserService.createUser(userInfo, tokens);

            expect(prisma.user.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    name: 'Unknown',
                    surname: 'Unknown',
                }),
            });
        });
    });

    describe('authenticate', () => {
        test('should authenticate existing user with existing connection', async () => {
            const existingConnection = {
                id: 'conn-123',
                userId: 1,
                user: {
                    id: 1,
                    name: 'John',
                    surname: 'Doe',
                    email: 'john@example.com',
                },
            };

            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(existingConnection);
            (SessionUtils.create as jest.Mock).mockResolvedValue('session-token-123');

            const userInfo = {
                provider: 'google',
                id: 'google-123',
                email: 'john@example.com',
            };

            const tokens = { access_token: 'token', expires_in: 3600 };

            const result = await OAuthUserService.authenticate(userInfo, tokens);

            expect(result.success).toBe(true);
            expect(result.sessionToken).toBe('session-token-123');
            expect(result.user).toEqual({
                id: 1,
                name: 'John',
                surname: 'Doe',
                email: 'john@example.com',
            });
        });

        test('should create pending connection when email is missing', async () => {
            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(null);
            (PendingOAuthService.createPendingConnection as jest.Mock).mockResolvedValue('pending-123');

            const userInfo = {
                provider: 'twitter',
                id: 'twitter-123',
                // No email
            };

            const tokens = { access_token: 'token' };

            const result = await OAuthUserService.authenticate(userInfo, tokens);

            expect(result.success).toBe(false);
            expect(result.requiresEmailVerification).toBe(true);
            expect(result.pendingId).toBe('pending-123');
            expect(PendingOAuthService.createPendingConnection).toHaveBeenCalledWith(userInfo, tokens);
        });

        test('should link to existing user when userId is provided', async () => {
            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(null);

            const userInfo = {
                provider: 'github',
                id: 'github-456',
                email: 'user@example.com',
            };

            const tokens = { access_token: 'token' };

            const result = await OAuthUserService.authenticate(userInfo, tokens, 5);

            expect(result.success).toBe(true);
            expect(result.message).toContain('Successfully linked');
        });

        test('should reject linking when connection belongs to different user', async () => {
            const existingConnection = {
                id: 'conn-123',
                userId: 1,
            };

            (prisma.oAuthConnection.findFirst as jest.Mock).mockResolvedValue(existingConnection);

            const userInfo = {
                provider: 'google',
                id: 'google-123',
            };

            const tokens = { access_token: 'token' };

            const result = await OAuthUserService.authenticate(userInfo, tokens, 2); // Different user ID

            expect(result.success).toBe(false);
            expect(result.message).toContain('already linked to another user');
        });
    });
});
