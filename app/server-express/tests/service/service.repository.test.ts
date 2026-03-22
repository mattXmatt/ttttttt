// Mock PrismaClient
const mockPrismaService = {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
};

jest.mock('@prisma/client', () => {
    return {
        PrismaClient: jest.fn().mockImplementation(() => ({
            service: mockPrismaService,
        })),
    };
});

import { ServiceRepository } from '../../src/service/service.repository';
import { CreateServiceDto, UpdateServiceDto } from '../../src/service/service.interface';

describe('ServiceRepository', () => {
    let serviceRepository: ServiceRepository;

    const mockService = {
        id: 'service-1',
        name: 'github',
        displayName: 'GitHub',
        description: 'GitHub service',
        iconUrl: 'https://github.com/icon.png',
        websiteUrl: 'https://github.com',
        colour: '#000000',
        requiresOAuth: true,
        oauthProvider: 'github',
        supportWebhooks: true,
        isActive: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
    };

    beforeEach(() => {
        jest.clearAllMocks();
        serviceRepository = new ServiceRepository();
        jest.spyOn(console, 'log').mockImplementation();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('createService', () => {
        it('should create new service successfully', async () => {
            const createData: CreateServiceDto = {
                name: 'github',
                displayName: 'GitHub',
                description: 'GitHub service',
                iconUrl: 'https://github.com/icon.png',
                websiteUrl: 'https://github.com',
                colour: '#000000',
                requiresOAuth: true,
                oauthProvider: 'github',
                isActive: true,
            };

            mockPrismaService.findFirst.mockResolvedValue(null);
            mockPrismaService.create.mockResolvedValue(mockService);

            const result = await serviceRepository.createService(createData);

            expect(mockPrismaService.findFirst).toHaveBeenCalledWith({
                where: { name: 'github' },
            });
            expect(mockPrismaService.create).toHaveBeenCalledWith({ data: createData });
            expect(result.success).toBe(true);
            expect(result.result).toBeDefined();
            expect((result.result as any)?.name).toBe('github');
        });

        it('should return error if service already exists', async () => {
            const createData: CreateServiceDto = {
                name: 'github',
                displayName: 'GitHub',
                description: 'GitHub service',
                requiresOAuth: true,
                isActive: true,
            };

            mockPrismaService.findFirst.mockResolvedValue(mockService);

            const result = await serviceRepository.createService(createData);

            expect(result.success).toBe(false);
            expect(result.message).toBe('github service already exists');
            expect(mockPrismaService.create).not.toHaveBeenCalled();
        });

        it('should handle database creation errors', async () => {
            const createData: CreateServiceDto = {
                name: 'discord',
                displayName: 'Discord',
                description: 'Discord service',
                requiresOAuth: true,
                isActive: true,
            };

            mockPrismaService.findFirst.mockResolvedValue(null);
            mockPrismaService.create.mockRejectedValue(new Error('Database error'));

            await expect(serviceRepository.createService(createData)).rejects.toThrow('Database error');
        });
    });

    describe('getAllServices', () => {
        it('should return all services', async () => {
            const services = [
                mockService,
                { ...mockService, id: 'service-2', name: 'discord' },
            ];

            mockPrismaService.findMany.mockResolvedValue(services);

            const result = await serviceRepository.getAllServices();

            expect(mockPrismaService.findMany).toHaveBeenCalled();
            expect(result.success).toBe(true);
            expect(result.result).toHaveLength(2);
        });

        it('should return empty array with success when no services found', async () => {
            mockPrismaService.findMany.mockResolvedValue([]);

            const result = await serviceRepository.getAllServices();

            expect(result.success).toBe(true);
            expect(result.message).toBe('No services found');
            expect(result.result).toEqual([]);
        });

        it('should handle database errors', async () => {
            mockPrismaService.findMany.mockRejectedValue(new Error('Database error'));

            await expect(serviceRepository.getAllServices()).rejects.toThrow('Database error');
        });
    });

    describe('getServiceByName', () => {
        it('should return service by name', async () => {
            mockPrismaService.findUnique.mockResolvedValue(mockService);

            const result = await serviceRepository.getServiceByName('github');

            expect(mockPrismaService.findUnique).toHaveBeenCalledWith({
                where: { name: 'github' },
            });
            expect(result.success).toBe(true);
            expect((result.result as any)?.name).toBe('github');
        });

        it('should return error if service not found', async () => {
            mockPrismaService.findUnique.mockResolvedValue(null);

            const result = await serviceRepository.getServiceByName('nonexistent');

            expect(result.success).toBe(false);
            expect(result.message).toBe('Service not found');
        });
    });

    describe('getServiceById', () => {
        it('should return service by id', async () => {
            mockPrismaService.findUnique.mockResolvedValue(mockService);

            const result = await serviceRepository.getServiceById('service-1');

            expect(mockPrismaService.findUnique).toHaveBeenCalledWith({
                where: { id: 'service-1' },
            });
            expect(result.success).toBe(true);
            expect((result.result as any)?.id).toBe('service-1');
        });

        it('should return error if service not found', async () => {
            mockPrismaService.findUnique.mockResolvedValue(null);

            const result = await serviceRepository.getServiceById('nonexistent');

            expect(result.success).toBe(false);
            expect(result.message).toBe('Service not found');
        });
    });

    describe('updateService', () => {
        it('should update service successfully', async () => {
            const updateData: UpdateServiceDto = {
                displayName: 'GitHub Updated',
                description: 'Updated description',
            };

            const updatedService = {
                ...mockService,
                displayName: 'GitHub Updated',
                description: 'Updated description',
            };

            mockPrismaService.findFirst.mockResolvedValue(mockService);
            mockPrismaService.update.mockResolvedValue(updatedService);

            const result = await serviceRepository.updateService('service-1', updateData);

            expect(mockPrismaService.findFirst).toHaveBeenCalledWith({
                where: { id: 'service-1' },
            });
            expect(mockPrismaService.update).toHaveBeenCalled();
            expect(result.success).toBe(true);
            expect((result.result as any)?.displayName).toBe('GitHub Updated');
        });

        it('should return error if service not found', async () => {
            const updateData: UpdateServiceDto = {
                displayName: 'Updated',
            };

            mockPrismaService.findFirst.mockResolvedValue(null);

            const result = await serviceRepository.updateService('nonexistent', updateData);

            expect(result.success).toBe(false);
            expect(result.message).toBe('Service not found');
            expect(mockPrismaService.update).not.toHaveBeenCalled();
        });

        it('should handle partial updates', async () => {
            const updateData: UpdateServiceDto = {
                colour: '#FF0000',
            };

            const updatedService = { ...mockService, colour: '#FF0000' };

            mockPrismaService.findFirst.mockResolvedValue(mockService);
            mockPrismaService.update.mockResolvedValue(updatedService);

            const result = await serviceRepository.updateService('service-1', updateData);

            expect(result.success).toBe(true);
            expect((result.result as any)?.colour).toBe('#FF0000');
        });

        it('should handle database update errors', async () => {
            const updateData: UpdateServiceDto = {
                displayName: 'Updated',
            };

            mockPrismaService.findFirst.mockResolvedValue(mockService);
            mockPrismaService.update.mockRejectedValue(new Error('Update failed'));

            await expect(
                serviceRepository.updateService('service-1', updateData)
            ).rejects.toThrow('Update failed');
        });
    });

    describe('deleteService', () => {
        it('should delete service successfully', async () => {
            mockPrismaService.findUnique.mockResolvedValue(mockService);
            mockPrismaService.delete.mockResolvedValue(mockService);

            const result = await serviceRepository.deleteService('service-1');

            expect(mockPrismaService.findUnique).toHaveBeenCalledWith({
                where: { id: 'service-1' },
            });
            expect(mockPrismaService.delete).toHaveBeenCalledWith({
                where: { id: 'service-1' },
            });
            expect(result.success).toBe(true);
            expect((result.result as any)?.id).toBe('service-1');
        });

        it('should return error if service not found', async () => {
            mockPrismaService.findUnique.mockResolvedValue(null);

            const result = await serviceRepository.deleteService('nonexistent');

            expect(result.success).toBe(false);
            expect(result.message).toBe('Service not found');
            expect(mockPrismaService.delete).not.toHaveBeenCalled();
        });

        it('should handle database deletion errors', async () => {
            mockPrismaService.findUnique.mockResolvedValue(mockService);
            mockPrismaService.delete.mockRejectedValue(new Error('Delete failed'));

            await expect(serviceRepository.deleteService('service-1')).rejects.toThrow('Delete failed');
        });
    });

    describe('edge cases', () => {
        it('should handle empty update data', async () => {
            const updateData: UpdateServiceDto = {};

            mockPrismaService.findFirst.mockResolvedValue(mockService);
            mockPrismaService.update.mockResolvedValue(mockService);

            const result = await serviceRepository.updateService('service-1', updateData);

            expect(result.success).toBe(true);
        });

        it('should handle service with minimal required fields', async () => {
            const minimalService = {
                id: 'service-min',
                name: 'minimal',
                displayName: 'Minimal',
                description: null,
                iconUrl: null,
                websiteUrl: null,
                colour: null,
                requiresOAuth: false,
                oauthProvider: null,
                isActive: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            };

            mockPrismaService.findUnique.mockResolvedValue(minimalService);

            const result = await serviceRepository.getServiceById('service-min');

            expect(result.success).toBe(true);
            expect((result.result as any)?.name).toBe('minimal');
        });

        it('should handle null optional fields in DTO mapping', async () => {
            const serviceWithNulls = {
                ...mockService,
                description: null,
                iconUrl: null,
                websiteUrl: null,
                colour: null,
                oauthProvider: null,
            };

            mockPrismaService.findUnique.mockResolvedValue(serviceWithNulls);

            const result = await serviceRepository.getServiceById('service-1');

            expect(result.success).toBe(true);
            expect(result.result).toBeDefined();
        });
    });
});
