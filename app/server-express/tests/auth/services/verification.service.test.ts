import { VerificationService } from '../../../src/auth/services/verification.service';

// Mock prisma
jest.mock('../../../src/config/prisma', () => ({
    prisma: {
        verificationToken: {
            create: jest.fn(),
            findFirst: jest.fn(),
            delete: jest.fn(),
            deleteMany: jest.fn(),
        },
    },
}));

// Mock EmailService
jest.mock('../../../src/auth/services/email.service', () => ({
    EmailService: {
        sendVerificationCode: jest.fn(),
    },
}));

import { prisma } from '../../../src/config/prisma';
import { EmailService } from '../../../src/auth/services/email.service';

describe('VerificationService', () => {
    const mockCreate = prisma.verificationToken.create as jest.Mock;
    const mockFindFirst = prisma.verificationToken.findFirst as jest.Mock;
    const mockDelete = prisma.verificationToken.delete as jest.Mock;
    const mockDeleteMany = prisma.verificationToken.deleteMany as jest.Mock;
    const mockSendEmail = EmailService.sendVerificationCode as jest.Mock;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('generateCode()', () => {
        it('should generate a 6-digit code', () => {
            const code = VerificationService.generateCode();

            expect(code).toHaveLength(6);
            expect(/^\d{6}$/.test(code)).toBe(true);
        });

        it('should pad code with leading zeros if necessary', () => {
            // Test multiple times to ensure padding works
            for (let i = 0; i < 10; i++) {
                const code = VerificationService.generateCode();
                expect(code).toHaveLength(6);
            }
        });

        it('should generate different codes on multiple calls', () => {
            const codes = new Set<string>();
            for (let i = 0; i < 100; i++) {
                codes.add(VerificationService.generateCode());
            }
            // Should have at least 50 unique codes out of 100 (very high probability)
            expect(codes.size).toBeGreaterThan(50);
        });
    });

    describe('createAndSendCode()', () => {
        it('should delete existing tokens before creating new one', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 1 });
            mockCreate.mockResolvedValueOnce({ id: 'token-1', token: '123456' });
            mockSendEmail.mockResolvedValueOnce(undefined);

            await VerificationService.createAndSendCode('user@example.com');

            expect(mockDeleteMany).toHaveBeenCalledWith({
                where: { identifier: 'user@example.com' },
            });
            expect(mockCreate).toHaveBeenCalled();
        });

        it('should create verification token in database', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 0 });
            mockCreate.mockResolvedValueOnce({ id: 'token-1', token: '123456' });
            mockSendEmail.mockResolvedValueOnce(undefined);

            const code = await VerificationService.createAndSendCode('user@example.com');

            expect(mockCreate).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    identifier: 'user@example.com',
                    token: code,
                    expiresAt: expect.any(Date),
                }),
            });
        });

        it('should set expiry to 10 minutes from now', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 0 });
            mockCreate.mockResolvedValueOnce({ id: 'token-1', token: '123456' });
            mockSendEmail.mockResolvedValueOnce(undefined);

            const before = new Date();
            before.setMinutes(before.getMinutes() + 9); // 9 minutes from now

            await VerificationService.createAndSendCode('user@example.com');

            const after = new Date();
            after.setMinutes(after.getMinutes() + 11); // 11 minutes from now

            const createCall = mockCreate.mock.calls[0][0];
            const expiresAt = createCall.data.expiresAt;

            expect(expiresAt.getTime()).toBeGreaterThan(before.getTime());
            expect(expiresAt.getTime()).toBeLessThan(after.getTime());
        });

        it('should send verification email', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 0 });
            mockCreate.mockResolvedValueOnce({ id: 'token-1', token: '123456' });
            mockSendEmail.mockResolvedValueOnce(undefined);

            const code = await VerificationService.createAndSendCode('user@example.com');

            expect(mockSendEmail).toHaveBeenCalledWith('user@example.com', code);
        });

        it('should use custom identifier when provided', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 0 });
            mockCreate.mockResolvedValueOnce({ id: 'token-1', token: '123456' });
            mockSendEmail.mockResolvedValueOnce(undefined);

            await VerificationService.createAndSendCode('user@example.com', 'custom-id-123');

            expect(mockDeleteMany).toHaveBeenCalledWith({
                where: { identifier: 'custom-id-123' },
            });
            expect(mockCreate).toHaveBeenCalledWith({
                data: expect.objectContaining({
                    identifier: 'custom-id-123',
                }),
            });
        });

        it('should return the generated code', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 0 });
            mockCreate.mockResolvedValueOnce({ id: 'token-1', token: '123456' });
            mockSendEmail.mockResolvedValueOnce(undefined);

            const code = await VerificationService.createAndSendCode('user@example.com');

            expect(code).toHaveLength(6);
            expect(/^\d{6}$/.test(code)).toBe(true);
        });
    });

    describe('validateCode()', () => {
        it('should return false if no matching token found', async () => {
            mockFindFirst.mockResolvedValueOnce(null);

            const isValid = await VerificationService.validateCode('user@example.com', '123456');

            expect(isValid).toBe(false);
            expect(mockFindFirst).toHaveBeenCalledWith({
                where: {
                    identifier: 'user@example.com',
                    token: '123456',
                },
            });
        });

        it('should return false if token is expired', async () => {
            const expiredDate = new Date();
            expiredDate.setMinutes(expiredDate.getMinutes() - 1); // 1 minute ago

            mockFindFirst.mockResolvedValueOnce({
                id: 'token-1',
                identifier: 'user@example.com',
                token: '123456',
                expiresAt: expiredDate,
            });
            mockDelete.mockResolvedValueOnce({});

            const isValid = await VerificationService.validateCode('user@example.com', '123456');

            expect(isValid).toBe(false);
            expect(mockDelete).toHaveBeenCalledWith({
                where: { id: 'token-1' },
            });
        });

        it('should delete expired token', async () => {
            const expiredDate = new Date();
            expiredDate.setMinutes(expiredDate.getMinutes() - 5);

            mockFindFirst.mockResolvedValueOnce({
                id: 'token-1',
                identifier: 'user@example.com',
                token: '123456',
                expiresAt: expiredDate,
            });
            mockDelete.mockResolvedValueOnce({});

            await VerificationService.validateCode('user@example.com', '123456');

            expect(mockDelete).toHaveBeenCalledTimes(1);
        });

        it('should return true if token is valid and not expired', async () => {
            const futureDate = new Date();
            futureDate.setMinutes(futureDate.getMinutes() + 5); // 5 minutes from now

            mockFindFirst.mockResolvedValueOnce({
                id: 'token-1',
                identifier: 'user@example.com',
                token: '123456',
                expiresAt: futureDate,
            });
            mockDelete.mockResolvedValueOnce({});

            const isValid = await VerificationService.validateCode('user@example.com', '123456');

            expect(isValid).toBe(true);
        });

        it('should delete token after successful validation', async () => {
            const futureDate = new Date();
            futureDate.setMinutes(futureDate.getMinutes() + 5);

            mockFindFirst.mockResolvedValueOnce({
                id: 'token-1',
                identifier: 'user@example.com',
                token: '123456',
                expiresAt: futureDate,
            });
            mockDelete.mockResolvedValueOnce({});

            await VerificationService.validateCode('user@example.com', '123456');

            expect(mockDelete).toHaveBeenCalledWith({
                where: { id: 'token-1' },
            });
        });

        it('should validate with custom identifier', async () => {
            const futureDate = new Date();
            futureDate.setMinutes(futureDate.getMinutes() + 5);

            mockFindFirst.mockResolvedValueOnce({
                id: 'token-1',
                identifier: 'custom-id-123',
                token: '654321',
                expiresAt: futureDate,
            });
            mockDelete.mockResolvedValueOnce({});

            const isValid = await VerificationService.validateCode('custom-id-123', '654321');

            expect(isValid).toBe(true);
            expect(mockFindFirst).toHaveBeenCalledWith({
                where: {
                    identifier: 'custom-id-123',
                    token: '654321',
                },
            });
        });
    });

    describe('cleanExpiredTokens()', () => {
        it('should delete all expired tokens', async () => {
            mockDeleteMany.mockResolvedValueOnce({ count: 5 });

            await VerificationService.cleanExpiredTokens();

            expect(mockDeleteMany).toHaveBeenCalledWith({
                where: {
                    expiresAt: {
                        lt: expect.any(Date),
                    },
                },
            });
        });

        it('should use current date as cutoff', async () => {
            const before = new Date();
            mockDeleteMany.mockResolvedValueOnce({ count: 3 });

            await VerificationService.cleanExpiredTokens();

            const after = new Date();
            const callArg = mockDeleteMany.mock.calls[0][0];
            const cutoffDate = callArg.where.expiresAt.lt;

            expect(cutoffDate.getTime()).toBeGreaterThanOrEqual(before.getTime());
            expect(cutoffDate.getTime()).toBeLessThanOrEqual(after.getTime());
        });
    });
});
