// Mock Prisma before imports
const mockPrisma = {
    session: {
        findUnique: jest.fn(),
        delete: jest.fn(),
    },
};

jest.mock('../../src/config/prisma', () => ({
    prisma: mockPrisma,
}));

import { getAuthUser } from '../../src/middleware/auth-helper';

describe('AuthHelper', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getAuthUser', () => {
        it('should return user for valid session token', async () => {
            const mockSession = {
                id: 'session-1',
                sessionToken: 'valid-token',
                expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
                user: {
                    id: 1,
                    name: 'John',
                    surname: 'Doe',
                    email: 'john.doe@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);

            const result = await getAuthUser('valid-token');

            expect(result).toEqual({
                id: 1,
                name: 'John',
                surname: 'Doe',
                email: 'john.doe@example.com',
            });
            expect(mockPrisma.session.findUnique).toHaveBeenCalledWith({
                where: { sessionToken: 'valid-token' },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            surname: true,
                            email: true,
                        },
                    },
                },
            });
        });

        it('should handle session token with Bearer prefix', async () => {
            const mockSession = {
                id: 'session-1',
                sessionToken: 'Bearer token-123',
                expiresAt: new Date(Date.now() + 3600000),
                user: {
                    id: 1,
                    name: 'Jane',
                    surname: 'Smith',
                    email: 'jane@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);

            const result = await getAuthUser('Bearer token-123');

            expect(result).toEqual({
                id: 1,
                name: 'Jane',
                surname: 'Smith',
                email: 'jane@example.com',
            });
        });

        it('should return undefined email if user email is null', async () => {
            const mockSession = {
                id: 'session-1',
                sessionToken: 'valid-token',
                expiresAt: new Date(Date.now() + 3600000),
                user: {
                    id: 2,
                    name: 'Bob',
                    surname: 'Builder',
                    email: null,
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);

            const result = await getAuthUser('valid-token');

            expect(result).toEqual({
                id: 2,
                name: 'Bob',
                surname: 'Builder',
                email: undefined,
            });
        });

        it('should throw error if no token provided', async () => {
            await expect(getAuthUser('')).rejects.toThrow('No authentification token provided');
            expect(mockPrisma.session.findUnique).not.toHaveBeenCalled();
        });

        it('should throw error if token is null/undefined', async () => {
            await expect(getAuthUser(null as any)).rejects.toThrow('No authentification token provided');
            await expect(getAuthUser(undefined as any)).rejects.toThrow('No authentification token provided');
        });

        it('should throw error if token format is invalid (only Bearer prefix)', async () => {
            await expect(getAuthUser('Bearer ')).rejects.toThrow('Invalid authentification token format');
            expect(mockPrisma.session.findUnique).not.toHaveBeenCalled();
        });

        it('should throw error if session not found', async () => {
            mockPrisma.session.findUnique.mockResolvedValue(null);

            await expect(getAuthUser('invalid-token')).rejects.toThrow('Invalid or expired session');

            expect(mockPrisma.session.findUnique).toHaveBeenCalledWith({
                where: { sessionToken: 'invalid-token' },
                include: expect.anything(),
            });
        });

        it('should throw error and delete session if expired', async () => {
            const expiredSession = {
                id: 'session-1',
                sessionToken: 'expired-token',
                expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
                user: {
                    id: 1,
                    name: 'John',
                    surname: 'Doe',
                    email: 'john@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(expiredSession);
            mockPrisma.session.delete.mockResolvedValue(expiredSession);

            await expect(getAuthUser('expired-token')).rejects.toThrow('Session has expired');

            expect(mockPrisma.session.delete).toHaveBeenCalledWith({
                where: { id: 'session-1' },
            });
        });

        it('should handle database errors gracefully', async () => {
            mockPrisma.session.findUnique.mockRejectedValue(new Error('Database connection error'));

            await expect(getAuthUser('valid-token')).rejects.toThrow('Database connection error');
        });

        it('should handle session with exactly current time as expiration', async () => {
            const now = new Date();
            const mockSession = {
                id: 'session-1',
                sessionToken: 'token',
                expiresAt: new Date(now.getTime() - 1), // 1ms in the past
                user: {
                    id: 1,
                    name: 'Test',
                    surname: 'User',
                    email: 'test@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);
            mockPrisma.session.delete.mockResolvedValue(mockSession);

            await expect(getAuthUser('token')).rejects.toThrow('Session has expired');
            expect(mockPrisma.session.delete).toHaveBeenCalled();
        });

        it('should handle session without Bearer prefix correctly', async () => {
            const mockSession = {
                id: 'session-1',
                sessionToken: 'plain-token',
                expiresAt: new Date(Date.now() + 3600000),
                user: {
                    id: 3,
                    name: 'Alice',
                    surname: 'Wonder',
                    email: 'alice@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);

            const result = await getAuthUser('plain-token');

            expect(result.id).toBe(3);
            expect(mockPrisma.session.findUnique).toHaveBeenCalledWith({
                where: { sessionToken: 'plain-token' },
                include: expect.anything(),
            });
        });

        it('should handle malformed Bearer prefix with multiple spaces', async () => {
            // Token becomes just spaces after removing "Bearer ", which should fail session lookup
            mockPrisma.session.findUnique.mockResolvedValue(null);

            await expect(getAuthUser('Bearer  ')).rejects.toThrow('Invalid or expired session');
        });

        it('should properly handle token starting with "Bearer" but as part of token', async () => {
            const mockSession = {
                id: 'session-1',
                sessionToken: 'Bearertoken123',
                expiresAt: new Date(Date.now() + 3600000),
                user: {
                    id: 4,
                    name: 'Test',
                    surname: 'User',
                    email: 'test@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);

            const result = await getAuthUser('Bearertoken123');

            expect(result.id).toBe(4);
            // Should query with original token since it doesn't match "Bearer " pattern
            expect(mockPrisma.session.findUnique).toHaveBeenCalledWith({
                where: { sessionToken: 'Bearertoken123' },
                include: expect.anything(),
            });
        });

        it('should handle very long expiration date', async () => {
            const mockSession = {
                id: 'session-1',
                sessionToken: 'token',
                expiresAt: new Date(Date.now() + 365 * 24 * 3600000), // 1 year from now
                user: {
                    id: 1,
                    name: 'Long',
                    surname: 'Session',
                    email: 'long@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(mockSession);

            const result = await getAuthUser('token');

            expect(result).toEqual({
                id: 1,
                name: 'Long',
                surname: 'Session',
                email: 'long@example.com',
            });
        });

        it('should handle session delete failure gracefully', async () => {
            const expiredSession = {
                id: 'session-1',
                sessionToken: 'expired-token',
                expiresAt: new Date(Date.now() - 1000),
                user: {
                    id: 1,
                    name: 'Test',
                    surname: 'User',
                    email: 'test@example.com',
                },
            };

            mockPrisma.session.findUnique.mockResolvedValue(expiredSession);
            mockPrisma.session.delete.mockRejectedValue(new Error('Delete failed'));

            await expect(getAuthUser('expired-token')).rejects.toThrow('Delete failed');
        });
    });
});
