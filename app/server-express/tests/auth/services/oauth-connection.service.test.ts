// Mock environment variables
process.env.JWT_SECRET = 'test-secret';
process.env.APP_URL = 'http://localhost:8080';

// Mock dependencies before imports
const mockGetProvider = jest.fn();
const mockGenerate = jest.fn();
const mockValidate = jest.fn();
const mockExchange = jest.fn();
const mockFetch = jest.fn();
const mockGetService = jest.fn();
const mockPrismaFindUnique = jest.fn();
const mockPrismaFindFirst = jest.fn();
const mockPrismaFindMany = jest.fn();
const mockPrismaCreate = jest.fn();
const mockPrismaUpdate = jest.fn();
const mockPrismaDelete = jest.fn();

jest.mock('../../../src/auth/config/oauth-providers.config', () => ({
    getProvider: mockGetProvider,
}));

jest.mock('../../../src/auth/utils/oauth-state.utils', () => ({
    OAuthStateUtils: {
        generate: mockGenerate,
        validate: mockValidate,
    },
}));

jest.mock('../../../src/auth/services/oauth-token.service', () => ({
    OAuthTokenService: {
        exchange: mockExchange,
    },
}));

jest.mock('../../../src/auth/services/oauth-userinfo.service', () => ({
    OAuthUserInfoService: {
        fetch: mockFetch,
    },
}));

jest.mock('../../../src/config/config-loader.service', () => ({
    ConfigLoaderService: {
        getService: mockGetService,
    },
}));

jest.mock('../../../src/config/prisma', () => ({
    prisma: {
        service: {
            findUnique: mockPrismaFindUnique,
        },
        oAuthConnection: {
            findFirst: mockPrismaFindFirst,
            findMany: mockPrismaFindMany,
            findUnique: mockPrismaFindUnique,
            create: mockPrismaCreate,
            update: mockPrismaUpdate,
            delete: mockPrismaDelete,
        },
        appletStep: {
            findMany: mockPrismaFindMany,
        },
    },
}));

// Mock fetch globally
global.fetch = jest.fn();

import { OAuthServiceConnectionService } from '../../../src/auth/services/oauth-connection.service';

describe('OAuthServiceConnectionService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('generateServiceAuthUrl', () => {
        it('should generate auth URL for service connection', async () => {
            const userId = 1;
            const serviceId = 'discord';
            const redirectUrl = 'http://localhost:8081/settings';

            mockGetService.mockResolvedValue({
                success: true,
                result: {
                    name: 'discord',
                    requiresOAuth: true,
                    oauthProvider: 'discord',
                    authorizationUrl: 'https://discord.com/api/oauth2/authorize',
                    defaultScope: ['identify', 'guilds'],
                },
            });

            mockGetProvider.mockReturnValue({
                clientId: 'discord-client-id',
                redirectUri: 'http://localhost:8080/oauth/discord/callback',
                scope: ['identify'],
                authorizationUrl: 'https://discord.com/api/oauth2/authorize',
            });

            mockGenerate.mockReturnValue('state-token-123');

            const authUrl = await OAuthServiceConnectionService.generateServiceAuthUrl(
                userId,
                serviceId,
                redirectUrl
            );

            expect(mockGetService).toHaveBeenCalledWith(serviceId);
            expect(mockGetProvider).toHaveBeenCalledWith('discord');
            expect(mockGenerate).toHaveBeenCalledWith(
                'discord',
                redirectUrl,
                'SERVICE',
                serviceId
            );
            expect(authUrl).toContain('discord.com/api/oauth2/authorize');
            expect(authUrl).toContain('client_id=discord-client-id');
            expect(authUrl).toContain('state=state-token-123');
            expect(authUrl).toContain('service%3Ddiscord'); // URL-encoded service=discord
        });

        it('should throw error if service not found', async () => {
            mockGetService.mockResolvedValue({
                success: false,
                result: null,
            });

            await expect(
                OAuthServiceConnectionService.generateServiceAuthUrl(1, 'unknown', '')
            ).rejects.toThrow('Service not found: unknown');
        });

        it('should throw error if service does not require OAuth', async () => {
            mockGetService.mockResolvedValue({
                success: true,
                result: {
                    name: 'some-service',
                    requiresOAuth: false,
                },
            });

            await expect(
                OAuthServiceConnectionService.generateServiceAuthUrl(1, 'some-service', '')
            ).rejects.toThrow('Service does not require OAuth');
        });

        it('should throw error if service has no OAuth provider', async () => {
            mockGetService.mockResolvedValue({
                success: true,
                result: {
                    name: 'some-service',
                    requiresOAuth: true,
                    oauthProvider: null,
                },
            });

            await expect(
                OAuthServiceConnectionService.generateServiceAuthUrl(1, 'some-service', '')
            ).rejects.toThrow('Service does not have OAuth provider configured');
        });

        it('should use provider params if specified', async () => {
            mockGetService.mockResolvedValue({
                success: true,
                result: {
                    name: 'github',
                    requiresOAuth: true,
                    oauthProvider: 'github',
                    defaultScope: ['repo'],
                },
            });

            mockGetProvider.mockReturnValue({
                clientId: 'github-client-id',
                redirectUri: 'http://localhost:8080/oauth/github/callback',
                scope: ['read:user'],
                authorizationUrl: 'https://github.com/login/oauth/authorize',
                params: {
                    allow_signup: 'false',
                },
            });

            mockGenerate.mockReturnValue('state-123');

            const authUrl = await OAuthServiceConnectionService.generateServiceAuthUrl(
                1,
                'github',
                ''
            );

            expect(authUrl).toContain('allow_signup=false');
        });
    });

    describe('handleServiceCallback', () => {
        it('should create new service connection successfully', async () => {
            const userId = 1;
            const provider = 'discord';
            const serviceId = 'discord';
            const code = 'auth-code-123';
            const state = 'state-token-123';

            mockValidate.mockReturnValue({
                provider: 'discord',
                type: 'SERVICE',
                serviceId: 'discord',
                redirectUrl: 'http://localhost:8081/settings',
            });

            mockGetService.mockResolvedValue({
                success: true,
                result: {
                    name: 'discord',
                },
            });

            mockGetProvider.mockReturnValue({
                clientId: 'discord-client',
                clientSecret: 'discord-secret',
                tokenUrl: 'https://discord.com/api/oauth2/token',
            });

            mockExchange.mockResolvedValue({
                access_token: 'access-token-123',
                refresh_token: 'refresh-token-456',
                expires_in: 3600,
                token_type: 'Bearer',
                scope: 'identify guilds',
            });

            mockFetch.mockResolvedValue({
                id: 'discord-user-123',
                email: 'user@discord.com',
            });

            mockPrismaFindUnique.mockResolvedValue({
                id: 'service-uuid',
                name: 'discord',
            });

            mockPrismaFindFirst.mockResolvedValue(null); // No existing connection

            mockPrismaCreate.mockResolvedValue({
                id: 'connection-uuid',
                provider: 'discord',
                serviceId: 'service-uuid',
                isActive: true,
            });

            const result = await OAuthServiceConnectionService.handleServiceCallback(
                userId,
                provider,
                serviceId,
                code,
                state
            );

            expect(result.success).toBe(true);
            expect(result.connection).toBeDefined();
            expect(result.connection?.id).toBe('connection-uuid');
            expect(mockPrismaCreate).toHaveBeenCalled();
        });

        it('should update existing service connection', async () => {
            mockValidate.mockReturnValue({
                provider: 'github',
                type: 'SERVICE',
                serviceId: 'github',
                redirectUrl: 'http://localhost:8081/settings',
            });

            mockGetService.mockResolvedValue({
                success: true,
                result: { name: 'github' },
            });

            mockGetProvider.mockReturnValue({
                clientId: 'github-client',
            });

            mockExchange.mockResolvedValue({
                access_token: 'new-access-token',
                refresh_token: 'new-refresh-token',
                expires_in: 3600,
            });

            mockFetch.mockResolvedValue({
                id: 'github-user-123',
            });

            mockPrismaFindUnique.mockResolvedValue({
                id: 'service-uuid',
                name: 'github',
            });

            mockPrismaFindFirst.mockResolvedValue({
                id: 'existing-connection-uuid',
            });

            mockPrismaUpdate.mockResolvedValue({
                id: 'existing-connection-uuid',
                provider: 'github',
                serviceId: 'service-uuid',
                isActive: true,
            });

            const result = await OAuthServiceConnectionService.handleServiceCallback(
                1,
                'github',
                'github',
                'code',
                'state'
            );

            expect(result.success).toBe(true);
            expect(mockPrismaUpdate).toHaveBeenCalled();
            expect(mockPrismaCreate).not.toHaveBeenCalled();
        });

        it('should handle invalid state', async () => {
            mockValidate.mockReturnValue({
                provider: 'discord',
                type: 'PLATFORM', // Wrong type
                serviceId: 'discord',
            });

            const result = await OAuthServiceConnectionService.handleServiceCallback(
                1,
                'discord',
                'discord',
                'code',
                'invalid-state'
            );

            expect(result.success).toBe(false);
            expect(result.message).toContain('Invalid state');
        });

        it('should handle service not found', async () => {
            mockValidate.mockReturnValue({
                provider: 'discord',
                type: 'SERVICE',
                serviceId: 'discord',
            });

            mockGetService.mockResolvedValue({
                success: false,
                result: null,
            });

            const result = await OAuthServiceConnectionService.handleServiceCallback(
                1,
                'discord',
                'discord',
                'code',
                'state'
            );

            expect(result.success).toBe(false);
            expect(result.message).toContain('Service not found');
        });

        it('should handle token exchange failure', async () => {
            mockValidate.mockReturnValue({
                provider: 'discord',
                type: 'SERVICE',
                serviceId: 'discord',
            });

            mockGetService.mockResolvedValue({
                success: true,
                result: { name: 'discord' },
            });

            mockGetProvider.mockReturnValue({});

            mockExchange.mockRejectedValue(new Error('Token exchange failed'));

            const result = await OAuthServiceConnectionService.handleServiceCallback(
                1,
                'discord',
                'discord',
                'code',
                'state'
            );

            expect(result.success).toBe(false);
            expect(result.message).toContain('Token exchange failed');
        });
    });

    describe('getUserConnections', () => {
        it('should return all user service connections', async () => {
            const userId = 1;
            const connections = [
                { id: 'conn-1', provider: 'discord', type: 'SERVICE', service: { name: 'discord' } },
                { id: 'conn-2', provider: 'github', type: 'SERVICE', service: { name: 'github' } },
            ];

            mockPrismaFindMany.mockResolvedValue(connections);

            const result = await OAuthServiceConnectionService.getUserConnections(userId);

            expect(mockPrismaFindMany).toHaveBeenCalledWith({
                where: {
                    userId,
                    type: 'SERVICE',
                },
                include: {
                    service: true,
                },
                orderBy: { createdAt: 'desc' },
            });
            expect(result).toEqual(connections);
        });

        it('should return empty array if no connections', async () => {
            mockPrismaFindMany.mockResolvedValue([]);

            const result = await OAuthServiceConnectionService.getUserConnections(1);

            expect(result).toEqual([]);
        });
    });

    describe('getUserServiceConnections', () => {
        it('should return connections for specific service', async () => {
            const userId = 1;
            const serviceId = 'discord';

            mockPrismaFindUnique.mockResolvedValue({
                id: 'service-uuid',
                name: 'discord',
            });

            mockPrismaFindMany.mockResolvedValue([
                { id: 'conn-1', provider: 'discord', serviceId: 'service-uuid' },
            ]);

            const result = await OAuthServiceConnectionService.getUserServiceConnections(
                userId,
                serviceId
            );

            expect(mockPrismaFindUnique).toHaveBeenCalledWith({
                where: { name: serviceId },
            });
            expect(mockPrismaFindMany).toHaveBeenCalledWith({
                where: {
                    userId,
                    type: 'SERVICE',
                    serviceId: 'service-uuid',
                },
                include: {
                    service: true,
                },
            });
            expect(result).toHaveLength(1);
        });

        it('should throw error if service not found', async () => {
            mockPrismaFindUnique.mockResolvedValue(null);

            await expect(
                OAuthServiceConnectionService.getUserServiceConnections(1, 'unknown')
            ).rejects.toThrow('Service not found: unknown');
        });
    });

    describe('disconnectService', () => {
        it('should disconnect service successfully', async () => {
            const userId = 1;
            const connectionId = 'conn-123';

            mockPrismaFindUnique.mockResolvedValue({
                id: connectionId,
                userId,
                type: 'SERVICE',
            });

            mockPrismaFindMany.mockResolvedValue([]); // No active applets

            mockPrismaDelete.mockResolvedValue({
                id: connectionId,
            });

            const result = await OAuthServiceConnectionService.disconnectService(
                userId,
                connectionId
            );

            expect(mockPrismaDelete).toHaveBeenCalledWith({
                where: { id: connectionId },
            });
            expect(result.id).toBe(connectionId);
        });

        it('should throw error if connection not found', async () => {
            mockPrismaFindUnique.mockResolvedValue(null);

            await expect(
                OAuthServiceConnectionService.disconnectService(1, 'unknown')
            ).rejects.toThrow('Connection not found or unauthorized');
        });

        it('should throw error if connection belongs to different user', async () => {
            mockPrismaFindUnique.mockResolvedValue({
                id: 'conn-123',
                userId: 2, // Different user
                type: 'SERVICE',
            });

            await expect(
                OAuthServiceConnectionService.disconnectService(1, 'conn-123')
            ).rejects.toThrow('Connection not found or unauthorized');
        });

        it('should throw error if connection is not SERVICE type', async () => {
            mockPrismaFindUnique.mockResolvedValue({
                id: 'conn-123',
                userId: 1,
                type: 'PLATFORM',
            });

            await expect(
                OAuthServiceConnectionService.disconnectService(1, 'conn-123')
            ).rejects.toThrow('Can only disconnect SERVICE connections');
        });

        it('should throw error if connection is used in active applets', async () => {
            mockPrismaFindUnique.mockResolvedValue({
                id: 'conn-123',
                userId: 1,
                type: 'SERVICE',
            });

            mockPrismaFindMany.mockResolvedValue([
                { id: 'step-1' },
                { id: 'step-2' },
            ]); // 2 active applets

            await expect(
                OAuthServiceConnectionService.disconnectService(1, 'conn-123')
            ).rejects.toThrow('Connection is used in 2 active applet(s)');
        });
    });

    describe('refreshConnection', () => {
        it('should refresh connection tokens successfully', async () => {
            const connectionId = 'conn-123';

            mockPrismaFindUnique.mockResolvedValue({
                id: connectionId,
                provider: 'discord',
                refreshToken: 'refresh-token-456',
            });

            mockGetProvider.mockReturnValue({
                clientId: 'discord-client',
                clientSecret: 'discord-secret',
                tokenUrl: 'https://discord.com/api/oauth2/token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({
                    access_token: 'new-access-token',
                    refresh_token: 'new-refresh-token',
                    expires_in: 3600,
                }),
            });

            mockPrismaUpdate.mockResolvedValue({
                id: connectionId,
                accessToken: 'new-access-token',
            });

            const result = await OAuthServiceConnectionService.refreshConnection(connectionId);

            expect(global.fetch).toHaveBeenCalledWith(
                'https://discord.com/api/oauth2/token',
                expect.objectContaining({
                    method: 'POST',
                })
            );
            expect(mockPrismaUpdate).toHaveBeenCalledWith({
                where: { id: connectionId },
                data: expect.objectContaining({
                    accessToken: 'new-access-token',
                    refreshToken: 'new-refresh-token',
                }),
            });
            expect(result.accessToken).toBe('new-access-token');
        });

        it('should throw error if connection not found', async () => {
            mockPrismaFindUnique.mockResolvedValue(null);

            await expect(
                OAuthServiceConnectionService.refreshConnection('unknown')
            ).rejects.toThrow('Connection not found');
        });

        it('should throw error if no refresh token', async () => {
            mockPrismaFindUnique.mockResolvedValue({
                id: 'conn-123',
                provider: 'discord',
                refreshToken: null,
            });

            await expect(
                OAuthServiceConnectionService.refreshConnection('conn-123')
            ).rejects.toThrow('no refresh token available');
        });

        it('should throw error if token refresh fails', async () => {
            mockPrismaFindUnique.mockResolvedValue({
                id: 'conn-123',
                provider: 'discord',
                refreshToken: 'refresh-token',
            });

            mockGetProvider.mockReturnValue({
                clientId: 'discord-client',
                clientSecret: 'discord-secret',
                tokenUrl: 'https://discord.com/api/oauth2/token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: false,
                status: 401,
            });

            await expect(
                OAuthServiceConnectionService.refreshConnection('conn-123')
            ).rejects.toThrow('Token refresh failed: 401');
        });

        it('should preserve old refresh token if new one not provided', async () => {
            mockPrismaFindUnique.mockResolvedValue({
                id: 'conn-123',
                provider: 'github',
                refreshToken: 'old-refresh-token',
            });

            mockGetProvider.mockReturnValue({
                clientId: 'github-client',
                clientSecret: 'github-secret',
                tokenUrl: 'https://github.com/login/oauth/access_token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({
                    access_token: 'new-access-token',
                    // No refresh_token in response
                    expires_in: 3600,
                }),
            });

            mockPrismaUpdate.mockResolvedValue({
                id: 'conn-123',
                accessToken: 'new-access-token',
                refreshToken: 'old-refresh-token',
            });

            await OAuthServiceConnectionService.refreshConnection('conn-123');

            expect(mockPrismaUpdate).toHaveBeenCalledWith({
                where: { id: 'conn-123' },
                data: expect.objectContaining({
                    refreshToken: 'old-refresh-token',
                }),
            });
        });
    });
});
