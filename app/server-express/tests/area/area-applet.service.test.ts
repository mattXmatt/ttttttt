import { AppletService } from '../../src/area/area-applet.service';
import {
  cleanDatabase,
  setupTestUser,
  setupTestService,
  setupTestEvent,
  setupTestConnection,
  disconnectDatabase,
  prisma,
} from '../setup/database';

describe('AppletService', () => {
  let testUserId: number;
  let testServiceId: string;
  let triggerEventId: string;
  let actionEventId: string;
  let connectionId: string;

  beforeAll(async () => {
    await cleanDatabase();

    // Setup test data
    const user = await setupTestUser();
    testUserId = user.id;

    const service = await setupTestService();
    testServiceId = service.id;

    const triggerEvent = await setupTestEvent(testServiceId, 'TRIGGER', 'github_new_push');
    triggerEventId = triggerEvent.id;

    const actionEvent = await setupTestEvent(testServiceId, 'ACTION', 'discord_send_message');
    actionEventId = actionEvent.id;

    const connection = await setupTestConnection(testUserId, testServiceId);
    connectionId = connection.id;
  });

  afterAll(async () => {
    await cleanDatabase();
    await disconnectDatabase();
  });

  afterEach(async () => {
    // Clean up applets after each test
    await prisma.appletStep.deleteMany();
    await prisma.applet.deleteMany();
  });

  describe('createApplet', () => {
    test('should create applet with valid data', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Test Applet',
        description: 'Test Description',
        isPublic: false,
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
            configuration: { repository: 'test/repo' },
          },
          {
            type: 'action',
            eventId: actionEventId,
            connectionId,
            execIndex: 1,
            configuration: { message: 'New push!' },
          },
        ],
      });

      expect(applet).toBeDefined();
      expect(applet?.name).toBe('Test Applet');
      expect(applet?.userId).toBe(testUserId);
      expect(applet?.appletSteps).toHaveLength(2);
      expect(applet?.appletSteps[0].type).toBe('TRIGGER');
      expect(applet?.appletSteps[1].type).toBe('ACTION');
    });

    test('should throw error when first step is not a trigger', async () => {
      await expect(
        AppletService.createApplet({
          userId: testUserId,
          name: 'Invalid Applet',
          steps: [
            {
              type: 'action',
              eventId: actionEventId,
              connectionId,
              execIndex: 0,
            },
          ],
        })
      ).rejects.toThrow('First step must be a trigger');
    });

    test('should throw error when connection does not belong to user', async () => {
      // Create another user
      const otherUser = await prisma.user.create({
        data: {
          name: 'Other',
          surname: 'User',
          email: 'other@example.com',
          password: 'password',
        },
      });

      await expect(
        AppletService.createApplet({
          userId: otherUser.id,
          name: 'Invalid Applet',
          steps: [
            {
              type: 'trigger',
              eventId: triggerEventId,
              connectionId, // belongs to testUserId
              execIndex: 0,
            },
          ],
        })
      ).rejects.toThrow('Invalid connection');

      await prisma.user.delete({ where: { id: otherUser.id } });
    });

    test('should throw error when connection is not SERVICE type', async () => {
      const oauthConnection = await prisma.oAuthConnection.create({
        data: {
          userId: testUserId,
          provider: 'github',
          type: 'AUTH',
          providerAccountId: 'oauth_account',
          isActive: true,
        },
      });

      await expect(
        AppletService.createApplet({
          userId: testUserId,
          name: 'Invalid Applet',
          steps: [
            {
              type: 'trigger',
              eventId: triggerEventId,
              connectionId: oauthConnection.id,
              execIndex: 0,
            },
          ],
        })
      ).rejects.toThrow('is not a SERVICE connection');

      await prisma.oAuthConnection.delete({ where: { id: oauthConnection.id } });
    });

    test('should throw error when event does not exist', async () => {
      await expect(
        AppletService.createApplet({
          userId: testUserId,
          name: 'Invalid Applet',
          steps: [
            {
              type: 'trigger',
              eventId: 'nonexistent_event',
              connectionId,
              execIndex: 0,
            },
          ],
        })
      ).rejects.toThrow('Event not found');
    });

    test('should create applet with conditions and schedule', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Scheduled Applet',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
            conditions: {
              conditions: [
                {
                  field: 'branch',
                  operator: 'equals',
                  value: 'main',
                },
              ],
            },
            schedule: '0 9 * * *',
          },
        ],
      });

      expect(applet?.appletSteps[0].conditions).toBeDefined();
      expect(applet?.appletSteps[0].schedule).toBe('0 9 * * *');
    });

    test('should create applet with delay', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Delayed Applet',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
          {
            type: 'action',
            eventId: actionEventId,
            connectionId,
            execIndex: 1,
            delayMinutes: 30,
          },
        ],
      });

      expect(applet?.appletSteps[1].delayMinutes).toBe(30);
    });
  });

  describe('getUserApplets', () => {
    test('should return all applets for a user', async () => {
      await AppletService.createApplet({
        userId: testUserId,
        name: 'Applet 1',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      await AppletService.createApplet({
        userId: testUserId,
        name: 'Applet 2',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      const applets = await AppletService.getUserApplets(testUserId);

      expect(applets).toHaveLength(2);
      expect(applets[0].name).toBe('Applet 2'); // ordered by createdAt desc
      expect(applets[1].name).toBe('Applet 1');
    });

    test('should return empty array when user has no applets', async () => {
      const newUser = await prisma.user.create({
        data: {
          name: 'New',
          surname: 'User',
          email: 'new@example.com',
          password: 'password',
        },
      });

      const applets = await AppletService.getUserApplets(newUser.id);

      expect(applets).toHaveLength(0);

      await prisma.user.delete({ where: { id: newUser.id } });
    });
  });

  describe('toggleApplet', () => {
    test('should toggle applet active status', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Toggle Test',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      expect(applet?.isActive).toBe(true);

      const toggled = await AppletService.toggleApplet(applet!.id, testUserId, false);

      expect(toggled.isActive).toBe(false);
    });

    test('should throw error when applet not found', async () => {
      await expect(
        AppletService.toggleApplet('nonexistent', testUserId, true)
      ).rejects.toThrow('Applet not found');
    });

    test('should throw error when user is unauthorized', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Test Applet',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      const otherUser = await prisma.user.create({
        data: {
          name: 'Other',
          surname: 'User',
          email: 'other2@example.com',
          password: 'password',
        },
      });

      await expect(
        AppletService.toggleApplet(applet!.id, otherUser.id, false)
      ).rejects.toThrow('Unauthorized');

      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('togglePublic', () => {
    test('should toggle applet public status', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Public Test',
        isPublic: false,
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      expect(applet?.isPublic).toBe(false);

      const toggled = await AppletService.togglePublic(applet!.id, testUserId, true);

      expect(toggled.isPublic).toBe(true);
    });

    test('should throw error when applet not found', async () => {
      await expect(
        AppletService.togglePublic('nonexistent', testUserId, true)
      ).rejects.toThrow('Applet not found');
    });

    test('should throw error when user is unauthorized', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Test Applet',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      const otherUser = await prisma.user.create({
        data: {
          name: 'Other',
          surname: 'User',
          email: 'other3@example.com',
          password: 'password',
        },
      });

      await expect(
        AppletService.togglePublic(applet!.id, otherUser.id, true)
      ).rejects.toThrow('Unauthorized');

      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });

  describe('deleteApplet', () => {
    test('should delete applet', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Delete Test',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      await AppletService.deleteApplet(applet!.id, testUserId);

      const deleted = await prisma.applet.findUnique({
        where: { id: applet!.id },
      });

      expect(deleted).toBeNull();
    });

    test('should throw error when applet not found', async () => {
      await expect(
        AppletService.deleteApplet('nonexistent', testUserId)
      ).rejects.toThrow('Applet not found');
    });

    test('should throw error when user is unauthorized', async () => {
      const applet = await AppletService.createApplet({
        userId: testUserId,
        name: 'Test Applet',
        steps: [
          {
            type: 'trigger',
            eventId: triggerEventId,
            connectionId,
            execIndex: 0,
          },
        ],
      });

      const otherUser = await prisma.user.create({
        data: {
          name: 'Other',
          surname: 'User',
          email: 'other4@example.com',
          password: 'password',
        },
      });

      await expect(
        AppletService.deleteApplet(applet!.id, otherUser.id)
      ).rejects.toThrow('Unauthorized');

      await prisma.user.delete({ where: { id: otherUser.id } });
    });
  });
});
