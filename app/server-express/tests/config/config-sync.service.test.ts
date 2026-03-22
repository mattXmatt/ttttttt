// Mock dependencies before imports
const mockPrisma = {
    provider: {
        upsert: jest.fn(),
        count: jest.fn(),
    },
    service: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
    },
    event: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
    },
};

const mockConfigLoader = {
    getAllProviders: jest.fn(),
    getAllServices: jest.fn(),
};

const mockFs = {
    existsSync: jest.fn(),
    readdirSync: jest.fn(),
    readFileSync: jest.fn(),
};

jest.mock('../../src/config/prisma', () => ({
    prisma: mockPrisma,
}));

jest.mock('../../src/config/config-loader.service', () => ({
    ConfigLoaderService: mockConfigLoader,
}));

jest.mock('fs', () => mockFs);

// Mock env
jest.mock('../../src/env', () => ({
    env: {
        CONFIG_DIR: '/test/config',
    },
}));

import { ConfigSyncService } from '../../src/config/config-sync.service';
import { EventType } from '@prisma/client';

describe('ConfigSyncService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        // Suppress console output during tests
        jest.spyOn(console, 'info').mockImplementation();
        jest.spyOn(console, 'warn').mockImplementation();
        jest.spyOn(console, 'error').mockImplementation();
        jest.spyOn(console, 'log').mockImplementation();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('syncAll', () => {
        it('should sync all configurations successfully', async () => {
            // Setup mock file system
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockImplementation((dirPath: string, options?: any) => {
                // Handle triggers and actions first (most specific)
                if (dirPath.includes('triggers')) {
                    return ['trigger1.json'];
                }
                if (dirPath.includes('actions')) {
                    return ['action1.json'];
                }
                // Handle provider root directory
                if (dirPath.endsWith('/providers')) {
                    return [
                        { name: 'github', isDirectory: () => true },
                        { name: 'discord', isDirectory: () => true },
                    ];
                }
                // Handle service directories within providers
                if ((dirPath.includes('github') || dirPath.includes('discord')) && !dirPath.includes('service1')) {
                    return [{ name: 'service1', isDirectory: () => true }];
                }
                return [];
            });

            mockFs.readFileSync.mockImplementation((filePath: string) => {
                if (filePath.includes('provider.json')) {
                    return JSON.stringify({
                        name: 'github',
                        displayName: 'GitHub',
                        description: 'GitHub provider',
                        iconUrl: 'icon.png',
                        websiteUrl: 'https://github.com',
                        requiresOAuth: true,
                        oauthProvider: 'github',
                        authorizationUrl: 'https://github.com/login/oauth/authorize',
                        tokenUrl: 'https://github.com/login/oauth/access_token',
                        userInfoUrl: 'https://api.github.com/user',
                        defaultScope: ['user'],
                        isActive: true,
                    });
                }
                if (filePath.includes('service.json')) {
                    return JSON.stringify({
                        name: 'github_service',
                        displayName: 'GitHub Service',
                        description: 'GitHub service',
                        iconUrl: 'icon.png',
                        websiteUrl: 'https://github.com',
                        requiresOAuth: true,
                        oauthProvider: 'github',
                        authorizationUrl: 'https://github.com/login/oauth/authorize',
                        tokenUrl: 'https://github.com/login/oauth/access_token',
                        userInfoUrl: 'https://api.github.com/user',
                        defaultScope: ['user'],
                        isActive: true,
                    });
                }
                if (filePath.includes('trigger1.json')) {
                    return JSON.stringify({
                        id: 'trigger1',
                        serviceId: 'github_service',
                        name: 'new_push',
                        displayName: 'New Push',
                        description: 'Triggered on new push',
                        parametersSchema: {},
                        pollInterval: 60,
                        isActive: true,
                    });
                }
                if (filePath.includes('action1.json')) {
                    return JSON.stringify({
                        id: 'action1',
                        serviceId: 'github_service',
                        name: 'create_issue',
                        displayName: 'Create Issue',
                        description: 'Creates an issue',
                        parametersSchema: {},
                        isActive: true,
                    });
                }
                return '{}';
            });

            mockPrisma.provider.upsert.mockResolvedValue({});
            mockPrisma.service.upsert.mockResolvedValue({});
            mockPrisma.service.findUnique.mockResolvedValue({ id: 'service-1' });
            mockPrisma.event.findUnique.mockResolvedValue(null);
            mockPrisma.event.create.mockResolvedValue({});
            mockConfigLoader.getAllProviders.mockResolvedValue({ success: true, result: [] });

            // Mock counts for summary
            mockPrisma.provider.count.mockResolvedValue(2);
            mockPrisma.service.count.mockResolvedValue(2);
            mockPrisma.event.count.mockImplementation((args: any) => {
                if (args?.where?.type === EventType.TRIGGER) return Promise.resolve(2);
                if (args?.where?.type === EventType.ACTION) return Promise.resolve(2);
                return Promise.resolve(4);
            });

            await ConfigSyncService.syncAll();

            expect(mockPrisma.provider.upsert).toHaveBeenCalled();
            expect(mockPrisma.service.upsert).toHaveBeenCalled();
            expect(mockPrisma.event.create).toHaveBeenCalled();
            expect(mockPrisma.provider.count).toHaveBeenCalled();
        });

        it('should handle missing providers directory', async () => {
            mockFs.existsSync.mockReturnValue(false);
            mockPrisma.provider.count.mockResolvedValue(0);
            mockPrisma.service.count.mockResolvedValue(0);
            mockPrisma.event.count.mockResolvedValue(0);

            await ConfigSyncService.syncAll();

            expect(mockPrisma.provider.upsert).not.toHaveBeenCalled();
            expect(mockPrisma.service.upsert).not.toHaveBeenCalled();
        });
    });

    describe('syncProvidersFromJSON', () => {
        it('should sync provider configuration', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockReturnValue([
                { name: 'github', isDirectory: () => true },
            ]);
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'github',
                    displayName: 'GitHub',
                    description: 'GitHub provider',
                    iconUrl: 'icon.png',
                    websiteUrl: 'https://github.com',
                    requiresOAuth: true,
                    oauthProvider: 'github',
                    authorizationUrl: 'https://github.com/login/oauth/authorize',
                    tokenUrl: 'https://github.com/login/oauth/access_token',
                    userInfoUrl: 'https://api.github.com/user',
                    defaultScope: ['user', 'repo'],
                    oauthParams: { prompt: 'consent' },
                    isActive: true,
                })
            );

            mockPrisma.provider.upsert.mockResolvedValue({});
            mockConfigLoader.getAllProviders.mockResolvedValue({ success: true, result: [] });

            await (ConfigSyncService as any).syncProvidersFromJSON();

            expect(mockPrisma.provider.upsert).toHaveBeenCalledWith({
                where: { name: 'github' },
                update: expect.objectContaining({
                    displayName: 'GitHub',
                    requiresOAuth: true,
                    defaultScope: ['user', 'repo'],
                    oauthParams: { prompt: 'consent' },
                }),
                create: expect.objectContaining({
                    name: 'github',
                    displayName: 'GitHub',
                }),
            });
        });

        it('should handle provider with no defaultScope', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockReturnValue([
                { name: 'simple', isDirectory: () => true },
            ]);
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'simple',
                    displayName: 'Simple Provider',
                    description: 'Simple provider',
                    iconUrl: 'icon.png',
                    websiteUrl: 'https://example.com',
                    requiresOAuth: false,
                    isActive: true,
                })
            );

            mockPrisma.provider.upsert.mockResolvedValue({});
            mockConfigLoader.getAllProviders.mockResolvedValue({ success: true, result: [] });

            await (ConfigSyncService as any).syncProvidersFromJSON();

            expect(mockPrisma.provider.upsert).toHaveBeenCalledWith({
                where: { name: 'simple' },
                update: expect.objectContaining({
                    defaultScope: [],
                    oauthParams: null,
                }),
                create: expect.objectContaining({
                    defaultScope: [],
                    oauthParams: null,
                }),
            });
        });

        it('should handle provider sync error', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockReturnValue([
                { name: 'error-provider', isDirectory: () => true },
            ]);
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'error-provider',
                    displayName: 'Error Provider',
                    isActive: true,
                })
            );

            mockPrisma.provider.upsert.mockRejectedValue(new Error('Database error'));
            mockConfigLoader.getAllProviders.mockResolvedValue({ success: true, result: [] });

            // Should not throw, just log error
            await expect((ConfigSyncService as any).syncProvidersFromJSON()).resolves.not.toThrow();
            expect(console.error).toHaveBeenCalled();
        });

        it('should skip provider without provider.json', async () => {
            mockFs.existsSync.mockImplementation((path: string) => {
                if (path.includes('provider.json')) return false;
                return true;
            });
            mockFs.readdirSync.mockReturnValue([
                { name: 'incomplete', isDirectory: () => true },
            ]);

            await (ConfigSyncService as any).syncProvidersFromJSON();

            expect(mockPrisma.provider.upsert).not.toHaveBeenCalled();
        });
    });

    describe('syncServicesFromJSON', () => {
        it('should sync service with array defaultScope', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockImplementation((dirPath: string) => {
                if (dirPath.includes('providers')) {
                    return [{ name: 'github', isDirectory: () => true }];
                }
                return [{ name: 'service1', isDirectory: () => true }];
            });
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'github_service',
                    displayName: 'GitHub Service',
                    description: 'Service description',
                    iconUrl: 'icon.png',
                    websiteUrl: 'https://github.com',
                    requiresOAuth: true,
                    oauthProvider: 'github',
                    authorizationUrl: 'https://github.com/oauth',
                    tokenUrl: 'https://github.com/token',
                    userInfoUrl: 'https://api.github.com/user',
                    defaultScope: ['repo', 'user'],
                    supportWebhooks: true,
                    webhookUrl: 'https://area.com/webhook/github',
                    isActive: true,
                })
            );

            mockPrisma.service.upsert.mockResolvedValue({});

            await (ConfigSyncService as any).syncServicesFromJSON();

            expect(mockPrisma.service.upsert).toHaveBeenCalledWith({
                where: { name: 'github_service' },
                update: expect.objectContaining({
                    defaultScope: 'repo,user',
                    supportWebhooks: true,
                    webhookUrl: 'https://area.com/webhook/github',
                }),
                create: expect.objectContaining({
                    defaultScope: 'repo,user',
                    supportWebhooks: true,
                }),
            });
        });

        it('should handle service with string defaultScope', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockImplementation((dirPath: string) => {
                if (dirPath.includes('providers')) {
                    return [{ name: 'provider1', isDirectory: () => true }];
                }
                return [{ name: 'service1', isDirectory: () => true }];
            });
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'service1',
                    displayName: 'Service 1',
                    description: 'Description',
                    iconUrl: 'icon.png',
                    defaultScope: 'read:user',
                    isActive: true,
                })
            );

            mockPrisma.service.upsert.mockResolvedValue({});

            await (ConfigSyncService as any).syncServicesFromJSON();

            expect(mockPrisma.service.upsert).toHaveBeenCalledWith({
                where: { name: 'service1' },
                update: expect.objectContaining({
                    defaultScope: 'read:user',
                }),
                create: expect.objectContaining({
                    defaultScope: 'read:user',
                }),
            });
        });

        it('should handle service without defaultScope', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockImplementation((dirPath: string) => {
                if (dirPath.includes('providers')) {
                    return [{ name: 'provider1', isDirectory: () => true }];
                }
                return [{ name: 'service1', isDirectory: () => true }];
            });
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'service1',
                    displayName: 'Service 1',
                    isActive: true,
                })
            );

            mockPrisma.service.upsert.mockResolvedValue({});

            await (ConfigSyncService as any).syncServicesFromJSON();

            expect(mockPrisma.service.upsert).toHaveBeenCalledWith({
                where: { name: 'service1' },
                update: expect.objectContaining({
                    defaultScope: null,
                    supportWebhooks: false,
                    webhookUrl: null,
                }),
                create: expect.objectContaining({
                    defaultScope: null,
                }),
            });
        });

        it('should skip service without service.json', async () => {
            mockFs.existsSync.mockImplementation((path: string) => {
                if (path.includes('service.json')) return false;
                return true;
            });
            mockFs.readdirSync.mockImplementation((dirPath: string) => {
                if (dirPath.includes('providers')) {
                    return [{ name: 'provider1', isDirectory: () => true }];
                }
                return [{ name: 'service1', isDirectory: () => true }];
            });

            await (ConfigSyncService as any).syncServicesFromJSON();

            expect(mockPrisma.service.upsert).not.toHaveBeenCalled();
        });

        it('should handle service sync error', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockImplementation((dirPath: string) => {
                if (dirPath.includes('providers')) {
                    return [{ name: 'provider1', isDirectory: () => true }];
                }
                return [{ name: 'service1', isDirectory: () => true }];
            });
            mockFs.readFileSync.mockReturnValue(
                JSON.stringify({
                    name: 'error-service',
                    displayName: 'Error Service',
                    isActive: true,
                })
            );

            mockPrisma.service.upsert.mockRejectedValue(new Error('Database error'));

            await expect((ConfigSyncService as any).syncServicesFromJSON()).resolves.not.toThrow();
            expect(console.error).toHaveBeenCalled();
        });
    });

    describe('syncEventsFromJSON', () => {
        it('should sync triggers and actions', async () => {
            mockFs.existsSync.mockReturnValue(true);
            mockFs.readdirSync.mockImplementation((dirPath: string, options?: any) => {
                if (dirPath.includes('providers') && !dirPath.includes('triggers') && !dirPath.includes('actions')) {
                    return [{ name: 'github', isDirectory: () => true }];
                }
                if (dirPath.includes('github') && !dirPath.includes('triggers') && !dirPath.includes('actions')) {
                    return [{ name: 'service1', isDirectory: () => true }];
                }
                if (dirPath.includes('triggers')) {
                    return ['trigger1.json'];
                }
                if (dirPath.includes('actions')) {
                    return ['action1.json'];
                }
                return [];
            });

            mockFs.readFileSync.mockImplementation((filePath: string) => {
                if (filePath.includes('trigger1.json')) {
                    return JSON.stringify({
                        id: 'trigger1',
                        serviceId: 'github_service',
                        name: 'new_push',
                        displayName: 'New Push',
                        description: 'Triggered on push',
                        parametersSchema: { repo: 'string' },
                        pollInterval: 60,
                        isActive: true,
                    });
                }
                if (filePath.includes('action1.json')) {
                    return JSON.stringify({
                        id: 'action1',
                        serviceId: 'github_service',
                        name: 'create_issue',
                        displayName: 'Create Issue',
                        description: 'Creates an issue',
                        parametersSchema: { title: 'string' },
                        isActive: true,
                    });
                }
                return '{}';
            });

            mockPrisma.service.findUnique.mockResolvedValue({ id: 'service-1' });
            mockPrisma.event.findUnique.mockResolvedValue(null);
            mockPrisma.event.create.mockResolvedValue({});

            await (ConfigSyncService as any).syncEventsFromJSON();

            expect(mockPrisma.event.create).toHaveBeenCalledTimes(2);
            expect(mockPrisma.event.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    id: 'trigger1',
                    type: EventType.TRIGGER,
                    name: 'new_push',
                }),
            });
            expect(mockPrisma.event.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    id: 'action1',
                    type: EventType.ACTION,
                    name: 'create_issue',
                }),
            });
        });

        it('should skip directories without triggers or actions', async () => {
            mockFs.existsSync.mockImplementation((path: string) => {
                if (path.includes('triggers') || path.includes('actions')) return false;
                return true;
            });
            mockFs.readdirSync.mockImplementation((dirPath: string) => {
                if (dirPath.includes('providers')) {
                    return [{ name: 'provider1', isDirectory: () => true }];
                }
                return [{ name: 'service1', isDirectory: () => true }];
            });

            await (ConfigSyncService as any).syncEventsFromJSON();

            expect(mockPrisma.event.create).not.toHaveBeenCalled();
            expect(mockPrisma.event.update).not.toHaveBeenCalled();
        });
    });

    describe('syncEvent', () => {
        it('should create new event if not exists', async () => {
            const eventConfig = {
                id: 'new_trigger',
                serviceId: 'github_service',
                name: 'new_push',
                displayName: 'New Push',
                description: 'Triggered on push',
                parametersSchema: { repo: 'string' },
                pollInterval: 60,
                isActive: true,
            };

            mockPrisma.service.findUnique.mockResolvedValue({ id: 'service-1' });
            mockPrisma.event.findUnique.mockResolvedValue(null);
            mockPrisma.event.create.mockResolvedValue({});

            await (ConfigSyncService as any).syncEvent(eventConfig, EventType.TRIGGER);

            expect(mockPrisma.event.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    id: 'new_trigger',
                    serviceId: 'service-1',
                    name: 'new_push',
                    type: EventType.TRIGGER,
                }),
            });
        });

        it('should update existing event', async () => {
            const eventConfig = {
                id: 'existing_action',
                serviceId: 'discord_service',
                name: 'send_message',
                displayName: 'Send Message',
                description: 'Sends a message',
                parametersSchema: { message: 'string' },
                isActive: true,
            };

            mockPrisma.service.findUnique.mockResolvedValue({ id: 'service-2' });
            mockPrisma.event.findUnique.mockResolvedValue({ id: 'event-123' });
            mockPrisma.event.update.mockResolvedValue({});

            await (ConfigSyncService as any).syncEvent(eventConfig, EventType.ACTION);

            expect(mockPrisma.event.update).toHaveBeenCalledWith({
                where: { id: 'event-123' },
                data: expect.objectContaining({
                    displayName: 'Send Message',
                    type: EventType.ACTION,
                }),
            });
        });

        it('should throw error if service not found', async () => {
            const eventConfig = {
                id: 'trigger1',
                serviceId: 'nonexistent_service',
                name: 'trigger',
                displayName: 'Trigger',
                isActive: true,
            };

            mockPrisma.service.findUnique.mockResolvedValue(null);

            await expect(
                (ConfigSyncService as any).syncEvent(eventConfig, EventType.TRIGGER)
            ).rejects.toThrow('Service not found in database: nonexistent_service');
        });

        it('should handle event without parametersSchema', async () => {
            const eventConfig = {
                id: 'simple_trigger',
                serviceId: 'service1',
                name: 'simple',
                displayName: 'Simple Trigger',
                description: 'Simple',
                isActive: true,
            };

            mockPrisma.service.findUnique.mockResolvedValue({ id: 'service-1' });
            mockPrisma.event.findUnique.mockResolvedValue(null);
            mockPrisma.event.create.mockResolvedValue({});

            await (ConfigSyncService as any).syncEvent(eventConfig, EventType.TRIGGER);

            expect(mockPrisma.event.create).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    parametersSchema: {},
                }),
            });
        });
    });

    describe('syncService', () => {
        it('should sync single service by name', async () => {
            const serviceConfig = {
                name: 'discord_service',
                displayName: 'Discord Service',
                description: 'Discord integration',
                iconUrl: 'icon.png',
                websiteUrl: 'https://discord.com',
                requiresOAuth: true,
                oauthProvider: 'discord',
                authorizationUrl: 'https://discord.com/oauth',
                tokenUrl: 'https://discord.com/token',
                userInfoUrl: 'https://discord.com/api/users/@me',
                defaultScope: ['identify', 'guilds'],
                isActive: true,
            };

            mockConfigLoader.getAllServices.mockResolvedValue({
                success: true,
                result: [serviceConfig],
            });
            mockPrisma.service.upsert.mockResolvedValue({});

            await ConfigSyncService.syncService('discord_service');

            expect(mockPrisma.service.upsert).toHaveBeenCalledWith({
                where: { name: 'discord_service' },
                update: expect.objectContaining({
                    displayName: 'Discord Service',
                    defaultScope: 'identify,guilds',
                }),
                create: expect.objectContaining({
                    name: 'discord_service',
                    displayName: 'Discord Service',
                }),
            });
        });

        it('should throw error if service config not found', async () => {
            mockConfigLoader.getAllServices.mockResolvedValue({
                success: true,
                result: [],
            });

            await expect(ConfigSyncService.syncService('nonexistent_service')).rejects.toThrow(
                'Service configuration not found: nonexistent_service'
            );
        });

        it('should throw error if getAllServices fails', async () => {
            mockConfigLoader.getAllServices.mockResolvedValue({
                success: false,
            });

            await expect(ConfigSyncService.syncService('any_service')).rejects.toThrow(
                'Failed to get services'
            );
        });

        it('should throw error if getAllServices returns null', async () => {
            mockConfigLoader.getAllServices.mockResolvedValue(null);

            await expect(ConfigSyncService.syncService('any_service')).rejects.toThrow(
                'Failed to get services'
            );
        });
    });

    describe('showDatabaseSummary', () => {
        it('should display database counts', async () => {
            mockPrisma.provider.count.mockResolvedValue(5);
            mockPrisma.service.count.mockResolvedValue(10);
            mockPrisma.event.count.mockImplementation((args: any) => {
                if (args?.where?.type === EventType.TRIGGER) return Promise.resolve(15);
                if (args?.where?.type === EventType.ACTION) return Promise.resolve(20);
                return Promise.resolve(35);
            });

            await (ConfigSyncService as any).showDatabaseSummary();

            expect(mockPrisma.provider.count).toHaveBeenCalled();
            expect(mockPrisma.service.count).toHaveBeenCalled();
            expect(mockPrisma.event.count).toHaveBeenCalledWith({
                where: { type: EventType.TRIGGER },
            });
            expect(mockPrisma.event.count).toHaveBeenCalledWith({
                where: { type: EventType.ACTION },
            });
            expect(console.info).toHaveBeenCalledWith('Database summary:', {
                providers: 5,
                services: 10,
                triggers: 15,
                actions: 20,
                total_events: 35,
            });
        });

        it('should handle database summary error', async () => {
            mockPrisma.provider.count.mockRejectedValue(new Error('Database error'));

            await (ConfigSyncService as any).showDatabaseSummary();

            expect(console.error).toHaveBeenCalledWith('Failed to get database summary', expect.any(Error));
        });
    });
});
