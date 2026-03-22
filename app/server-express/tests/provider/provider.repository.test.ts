const mockPrismaProvider = {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
};

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn().mockImplementation(() => ({
        provider: mockPrismaProvider,
    })),
}));

import { ProviderRepository } from '../../src/provider/provider.repository';
import { CreateProviderDto } from '../../src/provider/provider.interface';

describe('ProviderRepository', () => {
    let providerRepository: ProviderRepository;

    const mockProvider = {
        id: 'provider-1',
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
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
        providerRepository = new ProviderRepository();
    });

    describe('createProvider', () => {
        it('should create provider successfully', async () => {
            const createData: CreateProviderDto = {
                name: 'github',
                displayName: 'GitHub',
                description: 'GitHub provider',
                requiresOAuth: true,
                oauthProvider: 'github',
                isActive: true,
            };

            mockPrismaProvider.findFirst.mockResolvedValue(null);
            mockPrismaProvider.create.mockResolvedValue(mockProvider);

            const result = await providerRepository.createProvider(createData);

            expect(result.success).toBe(true);
            expect((result.result as any)?.name).toBe('github');
        });

        it('should return error if provider exists', async () => {
            const createData: CreateProviderDto = {
                name: 'github',
                displayName: 'GitHub',
                requiresOAuth: true,
                isActive: true,
            };

            mockPrismaProvider.findFirst.mockResolvedValue(mockProvider);

            const result = await providerRepository.createProvider(createData);

            expect(result.success).toBe(false);
            expect(result.message).toContain('already exists');
        });
    });

    describe('getAllProviders', () => {
        it('should return all providers', async () => {
            mockPrismaProvider.findMany.mockResolvedValue([mockProvider]);

            const result = await providerRepository.getAllProviders();

            expect(result.success).toBe(true);
            expect(Array.isArray(result.result)).toBe(true);
        });

        it('should return empty array if no providers', async () => {
            mockPrismaProvider.findMany.mockResolvedValue([]);

            const result = await providerRepository.getAllProviders();

            expect(result.success).toBe(true);
            expect(result.message).toBe('No providers found');
        });
    });

    describe('getProviderByName', () => {
        it('should return provider by name', async () => {
            mockPrismaProvider.findUnique.mockResolvedValue(mockProvider);

            const result = await providerRepository.getProviderByName('github');

            expect(result.success).toBe(true);
            expect((result.result as any)?.name).toBe('github');
        });

        it('should return error if not found', async () => {
            mockPrismaProvider.findUnique.mockResolvedValue(null);

            const result = await providerRepository.getProviderByName('nonexistent');

            expect(result.success).toBe(false);
        });
    });
});
