import { AppletService } from '../../src/area/area-applet.service';
import { ConfigLoaderService } from '../../src/config/config-loader.service';
import {
  cleanDatabase,
  setupTestUser,
  setupTestService,
  setupTestEvent,
  setupTestConnection,
  disconnectDatabase,
  prisma,
} from '../setup/database';

// Mock ConfigLoaderService
jest.mock('../../src/config/config-loader.service');

describe('AppletService - Prebuilt Instantiation', () => {
  let testUserId: number;
  let githubServiceId: string;
  let discordServiceId: string;
  let githubConnectionId: string;
  let discordConnectionId: string;

  beforeAll(async () => {
    await cleanDatabase();

    // Setup test user
    const user = await setupTestUser();
    testUserId = user.id;

    // Setup GitHub service
    const githubService = await prisma.service.create({
      data: {
        name: 'github',
        displayName: 'GitHub',
        requiresOAuth: true,
        isActive: true,
      },
    });
    githubServiceId = githubService.id;

    // Setup Discord service
    const discordService = await prisma.service.create({
      data: {
        name: 'discord',
        displayName: 'Discord',
        requiresOAuth: true,
        isActive: true,
      },
    });
    discordServiceId = discordService.id;

    // Create events
    await prisma.event.create({
      data: {
        id: 'github_new_push',
        serviceId: githubServiceId,
        type: 'TRIGGER',
        name: 'github_new_push',
        displayName: 'New Push',
        description: 'Triggered on new push',
        isActive: true,
      },
    });

    await prisma.event.create({
      data: {
        id: 'discord_send_message',
        serviceId: discordServiceId,
        type: 'ACTION',
        name: 'discord_send_message',
        displayName: 'Send Message',
        description: 'Send a Discord message',
        isActive: true,
      },
    });

    // Create connections
    const githubConnection = await setupTestConnection(testUserId, githubServiceId);
    githubConnectionId = githubConnection.id;

    const discordConnection = await setupTestConnection(testUserId, discordServiceId);
    discordConnectionId = discordConnection.id;
  });

  afterAll(async () => {
    await cleanDatabase();
    await disconnectDatabase();
  });

  afterEach(async () => {
    jest.clearAllMocks();
    await prisma.appletStep.deleteMany();
    await prisma.applet.deleteMany();
  });

  describe('createFromPrebuilt', () => {
    test('should create applet from prebuilt configuration', async () => {
      const mockPrebuiltConfig = {
        id: 'github_push_to_discord_dm',
        name: 'github_push_to_discord_dm',
        displayName: 'GitHub Push to Discord DM',
        description: 'Get notified in Discord when someone pushes to your repo',
        isActive: true,
        steps: [
          {
            type: 'trigger',
            eventId: 'github_new_push',
            serviceId: 'github',
            configuration: {
              repository: '{{config.repository}}',
              branch: '{{config.branch}}',
            },
            timing: {
              type: 'immediate',
            },
          },
          {
            type: 'action',
            eventId: 'discord_send_message',
            serviceId: 'discord',
            configuration: {
              message: 'New push to {{config.repository}} on branch {{config.branch}}',
            },
            timing: {
              type: 'immediate',
            },
          },
        ],
      };

      const mockGithubService = {
        success: true,
        result: {
          name: 'github',
          requiresOAuth: true,
        },
      };

      const mockDiscordService = {
        success: true,
        result: {
          name: 'discord',
          requiresOAuth: true,
        },
      };

      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: mockPrebuiltConfig,
      });

      (ConfigLoaderService.getService as jest.Mock)
        .mockResolvedValueOnce(mockGithubService)
        .mockResolvedValueOnce(mockDiscordService);

      const applet = await AppletService.createFromPrebuilt({
        userId: testUserId,
        prebuiltAppletId: 'github_push_to_discord_dm',
        configuration: {
          repository: 'user/repo',
          branch: 'main',
        },
        connectionMappings: {
          github: githubConnectionId,
          discord: discordConnectionId,
        },
      });

      expect(applet).toBeDefined();
      expect(applet?.name).toBe('GitHub Push to Discord DM');
      expect(applet?.appletSteps).toHaveLength(2);

      // Verify configuration variables were replaced
      const triggerStep = applet?.appletSteps.find((s) => s.type === 'TRIGGER');
      expect(triggerStep?.configuration).toEqual({
        repository: 'user/repo',
        branch: 'main',
      });

      const actionStep = applet?.appletSteps.find((s) => s.type === 'ACTION');
      expect(actionStep?.configuration).toEqual({
        message: 'New push to user/repo on branch main',
      });
    });

    test('should throw error when prebuilt applet not found', async () => {
      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: false,
        result: null,
      });

      await expect(
        AppletService.createFromPrebuilt({
          userId: testUserId,
          prebuiltAppletId: 'nonexistent',
          configuration: {},
          connectionMappings: {},
        })
      ).rejects.toThrow('Prebuilt applet not found');
    });

    test('should throw error when prebuilt applet is not active', async () => {
      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'inactive_applet',
          isActive: false,
          steps: [],
        },
      });

      await expect(
        AppletService.createFromPrebuilt({
          userId: testUserId,
          prebuiltAppletId: 'inactive_applet',
          configuration: {},
          connectionMappings: {},
        })
      ).rejects.toThrow('Prebuilt applet is not active');
    });

    test('should throw error when service config not found', async () => {
      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'test_applet',
          isActive: true,
          steps: [
            {
              type: 'trigger',
              eventId: 'test_event',
              serviceId: 'invalid_service',
            },
          ],
        },
      });

      (ConfigLoaderService.getService as jest.Mock).mockResolvedValue({
        success: false,
        result: null,
      });

      await expect(
        AppletService.createFromPrebuilt({
          userId: testUserId,
          prebuiltAppletId: 'test_applet',
          configuration: {},
          connectionMappings: {},
        })
      ).rejects.toThrow('Service config not found');
    });

    test('should throw error when OAuth connection is missing', async () => {
      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'test_applet',
          isActive: true,
          displayName: 'Test Applet',
          steps: [
            {
              type: 'trigger',
              eventId: 'github_new_push',
              serviceId: 'github',
              configuration: {},
            },
          ],
        },
      });

      (ConfigLoaderService.getService as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          name: 'github',
          requiresOAuth: true,
        },
      });

      await expect(
        AppletService.createFromPrebuilt({
          userId: testUserId,
          prebuiltAppletId: 'test_applet',
          configuration: {},
          connectionMappings: {}, // Missing GitHub connection
        })
      ).rejects.toThrow('Missing connection for OAuth service');
    });

    test('should throw error when connection belongs to different user', async () => {
      const otherUser = await prisma.user.create({
        data: {
          name: 'Other',
          surname: 'User',
          email: 'other@example.com',
          password: 'password',
        },
      });

      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'test_applet',
          isActive: true,
          displayName: 'Test Applet',
          steps: [
            {
              type: 'trigger',
              eventId: 'github_new_push',
              serviceId: 'github',
              configuration: {},
            },
          ],
        },
      });

      (ConfigLoaderService.getService as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          name: 'github',
          requiresOAuth: true,
        },
      });

      await expect(
        AppletService.createFromPrebuilt({
          userId: otherUser.id,
          prebuiltAppletId: 'test_applet',
          configuration: {},
          connectionMappings: {
            github: githubConnectionId, // Belongs to testUserId
          },
        })
      ).rejects.toThrow('Invalid connection for service');

      await prisma.user.delete({ where: { id: otherUser.id } });
    });

    test('should auto-create connection for non-OAuth service', async () => {
      // Create a non-OAuth service
      const redditService = await prisma.service.create({
        data: {
          name: 'reddit',
          displayName: 'Reddit',
          requiresOAuth: false,
          isActive: true,
        },
      });

      await prisma.event.create({
        data: {
          id: 'reddit_new_post',
          serviceId: redditService.id,
          type: 'TRIGGER',
          name: 'reddit_new_post',
          displayName: 'New Post',
          isActive: true,
        },
      });

      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'reddit_applet',
          isActive: true,
          displayName: 'Reddit to Discord',
          steps: [
            {
              type: 'trigger',
              eventId: 'reddit_new_post',
              serviceId: 'reddit',
              configuration: {},
            },
            {
              type: 'action',
              eventId: 'discord_send_message',
              serviceId: 'discord',
              configuration: {},
            },
          ],
        },
      });

      (ConfigLoaderService.getService as jest.Mock)
        .mockResolvedValueOnce({
          success: true,
          result: {
            name: 'reddit',
            requiresOAuth: false,
          },
        })
        .mockResolvedValueOnce({
          success: true,
          result: {
            name: 'discord',
            requiresOAuth: true,
          },
        });

      const applet = await AppletService.createFromPrebuilt({
        userId: testUserId,
        prebuiltAppletId: 'reddit_applet',
        configuration: {},
        connectionMappings: {
          discord: discordConnectionId,
          // Reddit connection will be auto-created
        },
      });

      expect(applet).toBeDefined();

      // Verify auto-created connection
      const autoConnection = await prisma.oAuthConnection.findFirst({
        where: {
          userId: testUserId,
          serviceId: redditService.id,
          type: 'SERVICE',
        },
      });

      expect(autoConnection).toBeDefined();
      expect(autoConnection?.providerAccountId).toBe(`system-${testUserId}`);
    });

    test('should handle nested configuration variables', async () => {
      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'complex_applet',
          isActive: true,
          displayName: 'Complex Applet',
          steps: [
            {
              type: 'trigger',
              eventId: 'github_new_push',
              serviceId: 'github',
              configuration: {
                repository: '{{config.repo}}',
                settings: {
                  branch: '{{config.branch}}',
                  path: 'src/{{config.directory}}',
                },
              },
            },
          ],
        },
      });

      (ConfigLoaderService.getService as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          name: 'github',
          requiresOAuth: true,
        },
      });

      const applet = await AppletService.createFromPrebuilt({
        userId: testUserId,
        prebuiltAppletId: 'complex_applet',
        configuration: {
          repo: 'user/project',
          branch: 'develop',
          directory: 'components',
        },
        connectionMappings: {
          github: githubConnectionId,
        },
      });

      const step = applet?.appletSteps[0];
      expect(step?.configuration).toEqual({
        repository: 'user/project',
        settings: {
          branch: 'develop',
          path: 'src/components',
        },
      });
    });

    test('should handle conditions with variable replacement', async () => {
      (ConfigLoaderService.getPrebuiltApplet as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          id: 'conditional_applet',
          isActive: true,
          displayName: 'Conditional Applet',
          steps: [
            {
              type: 'trigger',
              eventId: 'github_new_push',
              serviceId: 'github',
              configuration: {},
              conditions: [
                {
                  field: 'branch',
                  operator: 'equals',
                  value: '{{config.targetBranch}}',
                },
              ],
            },
          ],
        },
      });

      (ConfigLoaderService.getService as jest.Mock).mockResolvedValue({
        success: true,
        result: {
          name: 'github',
          requiresOAuth: true,
        },
      });

      const applet = await AppletService.createFromPrebuilt({
        userId: testUserId,
        prebuiltAppletId: 'conditional_applet',
        configuration: {
          targetBranch: 'production',
        },
        connectionMappings: {
          github: githubConnectionId,
        },
      });

      const step = applet?.appletSteps[0];
      expect(step?.conditions).toEqual({
        conditions: [
          {
            field: 'branch',
            operator: 'equals',
            value: 'production',
          },
        ],
      });
    });
  });
});
