const mockPrismaApplet = {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
};

jest.mock('@prisma/client', () => {
    const actual = jest.requireActual('@prisma/client');
    return {
        ...actual,
        PrismaClient: jest.fn().mockImplementation(() => ({
            applet: mockPrismaApplet,
        })),
    };
});

import { AppletRepository } from '../../src/applet/applet.repository';
import { CreateAppletDto, UpdateAppletDto } from '../../src/applet/applet.interface';

describe('AppletRepository', () => {
    let appletRepository: AppletRepository;

    const mockAppletWithSteps = {
        id: 'applet-1',
        name: 'Test Applet',
        userId: 1,
        description: 'Test description',
        category: 'automation',
        author: 'test-user',
        tags: ['test', 'automation'],
        isPublic: false,
        isActive: true,
        requiredServices: ['github', 'discord'],
        parameters: { key: 'value' },
        totalRuns: 0,
        lastRunAt: null,
        lastRunStatus: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        appletSteps: [
            {
                id: 'step-1',
                appletId: 'applet-1',
                eventId: 'event-1',
                connectionId: 'conn-1',
                type: 'TRIGGER',
                execIndex: 0,
                configuration: { repo: 'test/repo' },
                conditions: null,
                schedule: null,
                delayMinutes: 0,
                lastCheckedAt: null,
                lastTriggerData: null,
                createdAt: new Date(),
                updatedAt: new Date(),
                event: {
                    id: 'event-1',
                    serviceId: 'service-1',
                    name: 'new_push',
                    displayName: 'New Push',
                    type: 'TRIGGER',
                },
            },
        ],
    };

    beforeEach(() => {
        jest.clearAllMocks();
        appletRepository = new AppletRepository();
    });

    describe('createApplet', () => {
        it('should create applet with steps', async () => {
            const createData: CreateAppletDto = {
                name: 'Test Applet',
                userId: 1,
                description: 'Test description',
                isActive: true,
                steps: [
                    {
                        eventId: 'event-1',
                        serviceId: 'service-1',
                        connectionId: 'conn-1',
                        type: 'trigger',
                        execIndex: 0,
                        configuration: { repo: 'test/repo' },
                    },
                ],
            };

            mockPrismaApplet.create.mockResolvedValue(mockAppletWithSteps);

            const result = await appletRepository.createApplet(createData);

            expect(mockPrismaApplet.create).toHaveBeenCalled();
            expect(result.id).toBe('applet-1');
            expect(result.name).toBe('Test Applet');
            expect(result.steps).toHaveLength(1);
        });

        it('should create applet with default values', async () => {
            const createData: CreateAppletDto = {
                name: 'Simple Applet',
                userId: 1,
                steps: [],
            };

            const simpleApplet = {
                ...mockAppletWithSteps,
                name: 'Simple Applet',
                description: null,
                tags: [],
                isPublic: false,
                isActive: true,
                appletSteps: [],
            };

            mockPrismaApplet.create.mockResolvedValue(simpleApplet);

            const result = await appletRepository.createApplet(createData);

            expect(result.isActive).toBe(true);
            expect(result.isPublic).toBe(false);
            expect(result.steps).toHaveLength(0);
        });

        it('should handle creation errors', async () => {
            const createData: CreateAppletDto = {
                name: 'Test',
                userId: 1,
                steps: [],
            };

            mockPrismaApplet.create.mockRejectedValue(new Error('Creation failed'));

            await expect(appletRepository.createApplet(createData)).rejects.toThrow('Creation failed');
        });
    });

    describe('getAppletById', () => {
        it('should return applet by id', async () => {
            mockPrismaApplet.findUnique.mockResolvedValue(mockAppletWithSteps);

            const result = await appletRepository.getAppletById('applet-1');

            expect(mockPrismaApplet.findUnique).toHaveBeenCalledWith({
                where: { id: 'applet-1' },
                include: {
                    appletSteps: {
                        include: { event: true },
                    },
                },
            });
            expect(result?.id).toBe('applet-1');
        });

        it('should return null if applet not found', async () => {
            mockPrismaApplet.findUnique.mockResolvedValue(null);

            const result = await appletRepository.getAppletById('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('getAppletByUserId', () => {
        it('should return user applets', async () => {
            mockPrismaApplet.findMany.mockResolvedValue([mockAppletWithSteps]);

            const result = await appletRepository.getAppletByUserId(1);

            expect(mockPrismaApplet.findMany).toHaveBeenCalledWith({
                where: { userId: 1 },
                include: {
                    appletSteps: {
                        include: { event: true },
                    },
                },
            });
            expect(result).toHaveLength(1);
        });

        it('should return empty array if no applets', async () => {
            mockPrismaApplet.findMany.mockResolvedValue([]);

            const result = await appletRepository.getAppletByUserId(999);

            expect(result).toEqual([]);
        });
    });

    describe('getAllApplets', () => {
        it('should return all applets', async () => {
            mockPrismaApplet.findMany.mockResolvedValue([mockAppletWithSteps]);

            const result = await appletRepository.getAllApplets();

            expect(mockPrismaApplet.findMany).toHaveBeenCalled();
            expect(result).toHaveLength(1);
        });
    });

    describe('updateApplet', () => {
        it('should update applet', async () => {
            const updateData: UpdateAppletDto = {
                name: 'Updated Applet',
                description: 'Updated description',
                isActive: false,
            };

            const updatedApplet = {
                ...mockAppletWithSteps,
                name: 'Updated Applet',
                description: 'Updated description',
                isActive: false,
            };

            mockPrismaApplet.update.mockResolvedValue(updatedApplet);

            const result = await appletRepository.updateApplet('applet-1', updateData);

            expect(mockPrismaApplet.update).toHaveBeenCalledWith({
                where: { id: 'applet-1' },
                data: expect.objectContaining({
                    name: 'Updated Applet',
                    description: 'Updated description',
                    isActive: false,
                }),
                include: expect.anything(),
            });
            expect(result.name).toBe('Updated Applet');
        });

        it('should handle update errors', async () => {
            const updateData: UpdateAppletDto = {
                name: 'Updated',
            };

            mockPrismaApplet.update.mockRejectedValue(new Error('Update failed'));

            await expect(appletRepository.updateApplet('applet-1', updateData)).rejects.toThrow(
                'Update failed'
            );
        });
    });

    describe('deleteApplet', () => {
        it('should delete applet', async () => {
            mockPrismaApplet.delete.mockResolvedValue(mockAppletWithSteps);

            const result = await appletRepository.deleteApplet('applet-1');

            expect(mockPrismaApplet.delete).toHaveBeenCalledWith({
                where: { id: 'applet-1' },
                include: expect.anything(),
            });
            expect(result.id).toBe('applet-1');
        });

        it('should handle deletion errors', async () => {
            mockPrismaApplet.delete.mockRejectedValue(new Error('Deletion failed'));

            await expect(appletRepository.deleteApplet('applet-1')).rejects.toThrow('Deletion failed');
        });
    });

    describe('edge cases', () => {
        it('should handle applet with null parameters', async () => {
            const appletWithNullParams = {
                ...mockAppletWithSteps,
                parameters: null,
            };

            mockPrismaApplet.findUnique.mockResolvedValue(appletWithNullParams);

            const result = await appletRepository.getAppletById('applet-1');

            expect(result?.parameters).toBeNull();
        });

        it('should handle applet with empty steps', async () => {
            const appletNoSteps = {
                ...mockAppletWithSteps,
                appletSteps: [],
            };

            mockPrismaApplet.findUnique.mockResolvedValue(appletNoSteps);

            const result = await appletRepository.getAppletById('applet-1');

            expect(result?.steps).toEqual([]);
        });

        it('should handle applet with multiple steps', async () => {
            const appletMultiSteps = {
                ...mockAppletWithSteps,
                appletSteps: [
                    mockAppletWithSteps.appletSteps[0],
                    {
                        ...mockAppletWithSteps.appletSteps[0],
                        id: 'step-2',
                        type: 'ACTION',
                        execIndex: 1,
                    },
                ],
            };

            mockPrismaApplet.findUnique.mockResolvedValue(appletMultiSteps);

            const result = await appletRepository.getAppletById('applet-1');

            expect(result?.steps).toHaveLength(2);
        });
    });
});
