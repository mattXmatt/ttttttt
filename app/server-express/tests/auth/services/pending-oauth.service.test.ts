/**
 * Pending OAuth Service Tests
 * Tests for temporary OAuth connection storage during email verification
 */

// Mock prisma before importing the service
const mockPrisma = {
    pendingOAuthConnection: {
        deleteMany: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
    },
};

jest.mock('../../../src/config/prisma', () => ({
    prisma: mockPrisma,
}));

import { prisma } from '../../../src/config/prisma';
import { PendingOAuthService } from '../../../src/auth/services/pending-oauth.service';

describe('PendingOAuthService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createPendingConnection', () => {
        test('should create pending OAuth connection', async () => {
            const userInfo = {
                provider: 'twitter',
                id: 'twitter-123',
                firstName: 'John',
                lastName: 'Doe',
            };

            const tokens = {
                access_token: 'temp-token',
                refresh_token: 'temp-refresh',
                expires_in: 3600,
                token_type: 'Bearer',
                scope: 'read write',
                id_token: 'id-token',
            };

            const mockPending = { id: 'pending-abc123' };
            (prisma.pendingOAuthConnection.create as jest.Mock).mockResolvedValue(mockPending);

            const result = await PendingOAuthService.createPendingConnection(userInfo, tokens);

            expect(result).toBe('pending-abc123');

            // Should delete any existing pending connections first
            expect(prisma.pendingOAuthConnection.deleteMany).toHaveBeenCalledWith({
                where: {
                    provider: 'twitter',
                    providerAccountId: 'twitter-123',
                },
            });

            // Should create new pending connection
            expect(prisma.pendingOAuthConnection.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    provider: 'twitter',
                    providerAccountId: 'twitter-123',
                    accessToken: 'temp-token',
                    refreshToken: 'temp-refresh',
                    tokenType: 'Bearer',
                    scope: 'read write',
                    idToken: 'id-token',
                    userInfo: userInfo,
                }),
            });
        });

        test('should handle tokens with array scope', async () => {
            const userInfo = { provider: 'google', id: 'google-123' };
            const tokens = {
                access_token: 'token',
                scope: ['read', 'write', 'profile'],
            };

            const mockPending = { id: 'pending-xyz' };
            (prisma.pendingOAuthConnection.create as jest.Mock).mockResolvedValue(mockPending);

            await PendingOAuthService.createPendingConnection(userInfo, tokens);

            expect(prisma.pendingOAuthConnection.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    scope: 'read write profile',
                }),
            });
        });

        test('should set expiry 15 minutes from now', async () => {
            const userInfo = { provider: 'discord', id: 'discord-123' };
            const tokens = { access_token: 'token' };

            const mockPending = { id: 'pending-123' };
            (prisma.pendingOAuthConnection.create as jest.Mock).mockResolvedValue(mockPending);

            const beforeTime = new Date();
            await PendingOAuthService.createPendingConnection(userInfo, tokens);
            const afterTime = new Date();

            const createCall = (prisma.pendingOAuthConnection.create as jest.Mock).mock.calls[0][0];
            const expiresAt = createCall.data.expiresAt;

            // Should expire between 14 and 16 minutes from now (allowing 1 min buffer for test execution)
            const minExpiry = new Date(beforeTime.getTime() + 14 * 60 * 1000);
            const maxExpiry = new Date(afterTime.getTime() + 16 * 60 * 1000);

            expect(expiresAt >= minExpiry && expiresAt <= maxExpiry).toBe(true);
        });
    });

    describe('getPendingConnection', () => {
        test('should return pending connection with valid data', async () => {
            const now = new Date();
            const future = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes from now

            const mockPending = {
                id: 'pending-123',
                provider: 'twitter',
                providerAccountId: 'twitter-456',
                accessToken: 'stored-token',
                refreshToken: 'stored-refresh',
                tokenExpiresAt: Math.floor(Date.now() / 1000) + 3600,
                tokenType: 'Bearer',
                scope: 'read write',
                idToken: 'stored-id-token',
                userInfo: {
                    provider: 'twitter',
                    id: 'twitter-456',
                    firstName: 'Jane',
                    lastName: 'Smith',
                },
                expiresAt: future,
            };

            (prisma.pendingOAuthConnection.findUnique as jest.Mock).mockResolvedValue(mockPending);

            const result = await PendingOAuthService.getPendingConnection('pending-123');

            expect(result).not.toBeNull();
            expect(result?.userInfo).toEqual(mockPending.userInfo);
            expect(result?.tokens.access_token).toBe('stored-token');
            expect(result?.tokens.refresh_token).toBe('stored-refresh');
            expect(result?.tokens.token_type).toBe('Bearer');
        });

        test('should return null when pending connection not found', async () => {
            (prisma.pendingOAuthConnection.findUnique as jest.Mock).mockResolvedValue(null);

            const result = await PendingOAuthService.getPendingConnection('non-existent');

            expect(result).toBeNull();
        });

        test('should delete and return null when connection has expired', async () => {
            const past = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago

            const mockExpired = {
                id: 'pending-expired',
                expiresAt: past,
            };

            (prisma.pendingOAuthConnection.findUnique as jest.Mock).mockResolvedValue(mockExpired);

            const result = await PendingOAuthService.getPendingConnection('pending-expired');

            expect(result).toBeNull();
            expect(prisma.pendingOAuthConnection.delete).toHaveBeenCalledWith({
                where: { id: 'pending-expired' },
            });
        });

        test('should handle null refresh token', async () => {
            const future = new Date(Date.now() + 10 * 60 * 1000);

            const mockPending = {
                id: 'pending-123',
                accessToken: 'token',
                refreshToken: null,
                tokenExpiresAt: null,
                expiresAt: future,
                userInfo: { provider: 'test', id: 'test-123' },
            };

            (prisma.pendingOAuthConnection.findUnique as jest.Mock).mockResolvedValue(mockPending);

            const result = await PendingOAuthService.getPendingConnection('pending-123');

            expect(result?.tokens.refresh_token).toBeUndefined();
            expect(result?.tokens.expires_in).toBeUndefined();
        });
    });

    describe('deletePendingConnection', () => {
        test('should delete pending connection by ID', async () => {
            await PendingOAuthService.deletePendingConnection('pending-to-delete');

            expect(prisma.pendingOAuthConnection.delete).toHaveBeenCalledWith({
                where: { id: 'pending-to-delete' },
            });
        });
    });

    describe('cleanExpiredPending', () => {
        test('should delete all expired pending connections', async () => {
            await PendingOAuthService.cleanExpiredPending();

            expect(prisma.pendingOAuthConnection.deleteMany).toHaveBeenCalledWith({
                where: {
                    expiresAt: {
                        lt: expect.any(Date),
                    },
                },
            });
        });
    });
});
