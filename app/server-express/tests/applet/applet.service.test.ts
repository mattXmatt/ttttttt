/**
 * AppletService Tests
 *
 * Tests for AppletService CRUD operations including:
 * - createApplet with userId validation
 * - updateApplet with authorization checks
 * - deleteApplet with authorization checks
 * - getAppletById
 * - getAllApplets
 * - getAppletsByUserId
 */

import { AppletService } from '../../src/applet/applet.service';
import { AppletRepository } from '../../src/applet/applet.repository';
import { CreateAppletDto, AppletDto } from '../../src/applet/applet.interface';

// Mock the AppletRepository
jest.mock('../../src/applet/applet.repository');

describe('AppletService', () => {
    let appletService: AppletService;
    let mockAppletRepository: jest.Mocked<AppletRepository>;

    beforeEach(() => {
        // Clear all mocks before each test
        jest.clearAllMocks();

        // Create a new instance of AppletService
        appletService = new AppletService();

        // Get the mocked repository instance
        mockAppletRepository = (appletService as any).appletRepository as jest.Mocked<AppletRepository>;
    });

    describe('createApplet', () => {
        const mockCreateAppletDto: CreateAppletDto = {
            name: 'Test Applet',
            userId: 999, // WRONG - this will be ignored by the service
            description: 'Test description',
            tags: ['test'],
            author: 'Test Author',
            isPublic: false,
            isActive: true,
            requiredServices: ['github', 'discord'],
            steps: [] as any[] // Simplified to avoid schema issues
        };

        test('should pass userId parameter to repository, not data.userId', async () => {
            const mockAppletDto: AppletDto = {
                id: 'applet-123',
                name: 'Test Applet',
                userId: 123, // Correct userId from parameter
                description: 'Test description',
                category: null,
                tags: ['test'],
                author: 'Test Author',
                isPublic: false,
                isActive: true,
                requiredServices: ['github', 'discord'],
                steps: [] as any[],
                parameters: null,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            mockAppletRepository.createApplet.mockResolvedValue(mockAppletDto);

            // Call service with userId = 123
            const result = await appletService.createApplet(mockCreateAppletDto, 123);

            // Verify the repository was called
            expect(mockAppletRepository.createApplet).toHaveBeenCalledTimes(1);

            // CRITICAL TEST: The data passed to repository should have userId = 123 (from parameter)
            // NOT userId = 999 (from mockCreateAppletDto)
            const calledWith = mockAppletRepository.createApplet.mock.calls[0][0];

            // This test will FAIL because the service doesn't pass userId parameter!
            // It only passes the data object, which has userId = 999
            expect(calledWith).toHaveProperty('userId');
            expect(calledWith.userId).toBe(123); // Should use parameter, not DTO's userId

            expect(result.success).toBe(true);
        });

        test('should handle repository errors gracefully', async () => {
            mockAppletRepository.createApplet.mockRejectedValue(new Error('Database error'));

            const result = await appletService.createApplet(mockCreateAppletDto, 123);

            expect(result.success).toBe(false);
            expect(result.message).toBe('Failed to create applet');
        });

        test('demonstrates the bug: userId parameter is ignored', async () => {
            // Setup spy to capture exactly what's passed
            const spy = jest.fn().mockResolvedValue({
                id: 'test',
                name: 'Test',
                userId: 999,
                description: null,
                category: null,
                tags: [],
                author: null,
                isPublic: false,
                isActive: true,
                requiredServices: [],
                steps: [],
                parameters: null
            } as AppletDto);

            mockAppletRepository.createApplet = spy;

            // Call with userId = 123 in parameter
            await appletService.createApplet({
                name: 'Test',
                userId: 999, // DTO has 999
                steps: [] as any[]
            }, 123); // But parameter is 123!

            // Check what was actually passed to repository
            const actualData = spy.mock.calls[0][0];

            // BUG: The service passes data directly without setting userId from parameter
            // So actualData.userId will be 999 (from DTO), not 123 (from parameter)!
            console.log('userId in DTO:', 999);
            console.log('userId parameter:', 123);
            console.log('userId passed to repository:', actualData.userId);

            // This assertion shows the bug
            expect(actualData.userId).toBe(123); // FAILS - it's actually 999
        });
    });

    describe('updateApplet', () => {
        const mockAppletDto: AppletDto = {
            id: 'applet-123',
            name: 'Test Applet',
            userId: 123,
            description: 'Test description',
            category: null,
            tags: ['test'],
            author: 'Test Author',
            isPublic: false,
            isActive: true,
            requiredServices: ['github'],
            steps: [],
            parameters: null
        };

        test('should update applet when user owns it', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(mockAppletDto);
            mockAppletRepository.updateApplet.mockResolvedValue({
                ...mockAppletDto,
                name: 'Updated Applet'
            });

            const result = await appletService.updateApplet(
                'applet-123',
                { name: 'Updated Applet' },
                123
            );

            expect(result.success).toBe(true);
            expect((result.result as AppletDto).name).toBe('Updated Applet');
        });

        test('should reject update when user does not own applet', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(mockAppletDto);

            const result = await appletService.updateApplet(
                'applet-123',
                { name: 'Hacked Applet' },
                999 // Different userId
            );

            expect(result.success).toBe(false);
            expect(result.message).toBe('Forbidden: wrong rights to update this applet');
            expect(mockAppletRepository.updateApplet).not.toHaveBeenCalled();
        });

        test('should return error when applet not found', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(null);

            const result = await appletService.updateApplet(
                'nonexistent',
                { name: 'Updated' },
                123
            );

            expect(result.success).toBe(false);
            expect(result.message).toBe('Applet not found.');
        });
    });

    describe('deleteApplet', () => {
        const mockAppletDto: AppletDto = {
            id: 'applet-123',
            name: 'Test Applet',
            userId: 123,
            description: 'Test description',
            category: null,
            tags: [],
            author: null,
            isPublic: false,
            isActive: true,
            requiredServices: [],
            steps: [],
            parameters: null
        };

        test('should delete applet when user owns it', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(mockAppletDto);
            mockAppletRepository.deleteApplet.mockResolvedValue(mockAppletDto);

            const result = await appletService.deleteApplet('applet-123', 123);

            expect(result.success).toBe(true);
            expect(mockAppletRepository.deleteApplet).toHaveBeenCalledWith('applet-123');
        });

        test('should reject delete when user does not own applet', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(mockAppletDto);

            const result = await appletService.deleteApplet('applet-123', 999);

            expect(result.success).toBe(false);
            expect(result.message).toBe('Forbidden: wrong rights to delete the applet');
            expect(mockAppletRepository.deleteApplet).not.toHaveBeenCalled();
        });

        test('should return error when applet not found', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(null);

            const result = await appletService.deleteApplet('nonexistent', 123);

            expect(result.success).toBe(false);
            expect(result.message).toBe('Applet not found.');
        });
    });

    describe('getAppletById', () => {
        test('should return applet when found', async () => {
            const mockApplet: AppletDto = {
                id: 'applet-123',
                name: 'Test Applet',
                userId: 123,
                description: null,
                category: null,
                tags: [],
                author: null,
                isPublic: false,
                isActive: true,
                requiredServices: [],
                steps: [],
                parameters: null
            };

            mockAppletRepository.getAppletById.mockResolvedValue(mockApplet);

            const result = await appletService.getAppletById('applet-123');

            expect(result.success).toBe(true);
            expect(result.result).toEqual(mockApplet);
        });

        test('should return error when applet not found', async () => {
            mockAppletRepository.getAppletById.mockResolvedValue(null);

            const result = await appletService.getAppletById('nonexistent');

            expect(result.success).toBe(false);
            expect(result.message).toBe('Applet not found.');
        });
    });

    describe('getAllApplets', () => {
        test('should return all applets', async () => {
            const mockApplets: AppletDto[] = [
                {
                    id: 'applet-1',
                    name: 'Applet 1',
                    userId: 123,
                    description: null,
                    category: null,
                    tags: [],
                    author: null,
                    isPublic: true,
                    isActive: true,
                    requiredServices: [],
                    steps: [],
                    parameters: null
                },
                {
                    id: 'applet-2',
                    name: 'Applet 2',
                    userId: 456,
                    description: null,
                    category: null,
                    tags: [],
                    author: null,
                    isPublic: true,
                    isActive: true,
                    requiredServices: [],
                    steps: [],
                    parameters: null
                }
            ];

            mockAppletRepository.getAllApplets.mockResolvedValue(mockApplets);

            const result = await appletService.getAllApplets();

            expect(result.success).toBe(true);
            expect(result.result).toEqual(mockApplets);
        });

        test('should return empty array when no applets exist', async () => {
            mockAppletRepository.getAllApplets.mockResolvedValue([]);

            const result = await appletService.getAllApplets();

            expect(result.success).toBe(true);
            expect(result.result).toEqual([]);
        });
    });

    describe('getAppletsByUserId', () => {
        test('should return user applets', async () => {
            const mockApplets: AppletDto[] = [
                {
                    id: 'applet-1',
                    name: 'User Applet 1',
                    userId: 123,
                    description: null,
                    category: null,
                    tags: [],
                    author: null,
                    isPublic: false,
                    isActive: true,
                    requiredServices: [],
                    steps: [],
                    parameters: null
                }
            ];

            mockAppletRepository.getAppletByUserId.mockResolvedValue(mockApplets);

            const result = await appletService.getAppletsByUserId(123);

            expect(result.success).toBe(true);
            expect(result.result).toEqual(mockApplets);
        });

        test('should return empty array when user has no applets', async () => {
            mockAppletRepository.getAppletByUserId.mockResolvedValue([]);

            const result = await appletService.getAppletsByUserId(999);

            expect(result.success).toBe(true);
            expect(result.result).toEqual([]);
        });
    });
});
