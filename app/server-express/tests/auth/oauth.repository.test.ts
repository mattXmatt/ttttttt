const mockPrismaOAuth = {
    create: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
};

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn().mockImplementation(() => ({
        oAuthConnection: mockPrismaOAuth,
    })),
}));

import { OauthConnectionRepository } from '../../src/auth/oauth.repository';
import { CreateOAuthConnectionDto } from '../../src/auth/interfaces/auth.interfaces';

describe('OauthConnectionRepository', () => {
    let repository: OauthConnectionRepository;

    const mockConnection = {
        id: 'conn-1',
        userId: 1,
        provider: 'github',
        type: 'SERVICE',
        providerAccountId: '12345',
        accessToken: 'token',
        refreshToken: 'refresh',
        expiresAt: new Date(),
        tokenType: 'Bearer',
        scope: 'user:email',
        idToken: null,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
        repository = new OauthConnectionRepository();
    });

    describe('createOauthConnection', () => {
        it('should create OAuth connection', async () => {
            const createData: CreateOAuthConnectionDto = {
                userId: 1,
                providerId: 'github',
                type: 'SERVICE',
                providerAccountId: '12345',
                accessToken: 'token',
                isActive: true,
            };

            mockPrismaOAuth.create.mockResolvedValue(mockConnection);

            const result = await repository.createOauthConnection(createData);

            expect(result.id).toBe('conn-1');
            expect(result.providerId).toBe('github');
        });
    });

    describe('getOauthConnectionById', () => {
        it('should return connection by id', async () => {
            mockPrismaOAuth.findUnique.mockResolvedValue(mockConnection);

            const result = await repository.getOauthConnectionById('conn-1');

            expect(result?.id).toBe('conn-1');
        });

        it('should return null if not found', async () => {
            mockPrismaOAuth.findUnique.mockResolvedValue(null);

            const result = await repository.getOauthConnectionById('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('getOauthConnectionByProvider', () => {
        it('should return connection by provider', async () => {
            mockPrismaOAuth.findFirst.mockResolvedValue(mockConnection);

            const result = await repository.getOauthConnectionByProvider(1, 'github');

            expect(result?.providerId).toBe('github');
        });

        it('should return null if not found', async () => {
            mockPrismaOAuth.findFirst.mockResolvedValue(null);

            const result = await repository.getOauthConnectionByProvider(1, 'discord');

            expect(result).toBeNull();
        });
    });

    describe('getOauthConnectionsByUserId', () => {
        it('should return all connections for user', async () => {
            mockPrismaOAuth.findMany.mockResolvedValue([mockConnection]);

            const result = await repository.getOauthConnectionsByUserId(1);

            expect(result).toHaveLength(1);
            expect(result[0].userId).toBe(1);
        });
    });
});
