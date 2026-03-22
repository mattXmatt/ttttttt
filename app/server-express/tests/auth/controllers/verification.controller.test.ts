import { Request, Response } from 'express';
import { VerificationController } from '../../../src/auth/controllers/verification.controller';

// Mock services
jest.mock('../../../src/auth/services/verification.service');
jest.mock('../../../src/auth/services/oauth-user.service');
jest.mock('../../../src/auth/services/email.service');

import { VerificationService } from '../../../src/auth/services/verification.service';
import { OAuthUserService } from '../../../src/auth/services/oauth-user.service';
import { EmailService } from '../../../src/auth/services/email.service';

describe('VerificationController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockJson: jest.Mock;
    let mockStatus: jest.Mock;
    let mockCookie: jest.Mock;

    beforeEach(() => {
        jest.clearAllMocks();

        mockJson = jest.fn();
        mockStatus = jest.fn().mockReturnThis();
        mockCookie = jest.fn().mockReturnThis();

        mockRequest = {
            body: {},
        };

        mockResponse = {
            status: mockStatus,
            json: mockJson,
            cookie: mockCookie,
        };

        // Reset mock implementations
        (VerificationService.createAndSendCode as jest.Mock).mockReset();
        (VerificationService.validateCode as jest.Mock).mockReset();
        (OAuthUserService.completeEmailVerification as jest.Mock).mockReset();
        (EmailService.sendAccountLinkingNotification as jest.Mock).mockReset();
    });

    describe('sendVerificationCode()', () => {
        it('should send verification code successfully', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
            };

            (VerificationService.createAndSendCode as jest.Mock).mockResolvedValueOnce('123456');

            await VerificationController.sendVerificationCode(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(VerificationService.createAndSendCode).toHaveBeenCalledWith(
                'user@example.com',
                'pending-123'
            );
            expect(mockStatus).toHaveBeenCalledWith(200);
            expect(mockJson).toHaveBeenCalledWith({
                success: true,
                message: 'Verification code sent to your email',
            });
        });

        it('should return 400 if pendingId is missing', async () => {
            mockRequest.body = {
                email: 'user@example.com',
            };

            await VerificationController.sendVerificationCode(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Pending ID and email are required',
            });
            expect(VerificationService.createAndSendCode).not.toHaveBeenCalled();
        });

        it('should return 400 if email is missing', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
            };

            await VerificationController.sendVerificationCode(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Pending ID and email are required',
            });
        });

        it('should return 400 for invalid email format', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'invalid-email',
            };

            await VerificationController.sendVerificationCode(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Invalid email format',
            });
            expect(VerificationService.createAndSendCode).not.toHaveBeenCalled();
        });

        it('should accept valid email formats', async () => {
            const validEmails = [
                'user@example.com',
                'test.user@example.co.uk',
                'user+tag@example.com',
                'user123@test-domain.com',
            ];

            for (const email of validEmails) {
                jest.clearAllMocks();
                mockRequest.body = {
                    pendingId: 'pending-123',
                    email,
                };

                (VerificationService.createAndSendCode as jest.Mock).mockResolvedValueOnce('123456');

                await VerificationController.sendVerificationCode(
                    mockRequest as Request,
                    mockResponse as Response
                );

                expect(mockStatus).toHaveBeenCalledWith(200);
                expect(VerificationService.createAndSendCode).toHaveBeenCalled();
            }
        });

        it('should return 500 if service throws error', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
            };

            (VerificationService.createAndSendCode as jest.Mock).mockRejectedValueOnce(
                new Error('Email service error')
            );

            await VerificationController.sendVerificationCode(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(500);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Failed to send verification code',
            });
        });
    });

    describe('validateCodeAndCompleteOAuth()', () => {
        it('should validate code and complete OAuth successfully', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(true);
            (OAuthUserService.completeEmailVerification as jest.Mock).mockResolvedValueOnce({
                success: true,
                sessionToken: 'session-token-123',
                user: {
                    id: 'user-1',
                    email: 'user@example.com',
                    name: 'Test User',
                },
            });
            (EmailService.sendAccountLinkingNotification as jest.Mock).mockResolvedValueOnce(undefined);

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(VerificationService.validateCode).toHaveBeenCalledWith('pending-123', '123456');
            expect(OAuthUserService.completeEmailVerification).toHaveBeenCalledWith(
                'pending-123',
                'user@example.com'
            );
            expect(mockCookie).toHaveBeenCalledWith(
                'sessionToken',
                'session-token-123',
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: 'lax',
                    maxAge: 7 * 24 * 60 * 60 * 1000,
                })
            );
            expect(EmailService.sendAccountLinkingNotification).toHaveBeenCalledWith(
                'user@example.com',
                'OAuth provider'
            );
            expect(mockStatus).toHaveBeenCalledWith(200);
        });

        it('should return 400 if pendingId is missing', async () => {
            mockRequest.body = {
                email: 'user@example.com',
                code: '123456',
            };

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Pending ID, email, and code are required',
            });
        });

        it('should return 400 if email is missing', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                code: '123456',
            };

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
        });

        it('should return 400 if code is missing', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
            };

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
        });

        it('should return 400 if code is invalid', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '999999',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(false);

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Invalid or expired verification code',
            });
            expect(OAuthUserService.completeEmailVerification).not.toHaveBeenCalled();
        });

        it('should return 400 if OAuth completion fails', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(true);
            (OAuthUserService.completeEmailVerification as jest.Mock).mockResolvedValueOnce({
                success: false,
                message: 'Pending OAuth not found',
            });

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(400);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Pending OAuth not found',
            });
        });

        it('should not set cookie if no sessionToken returned', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(true);
            (OAuthUserService.completeEmailVerification as jest.Mock).mockResolvedValueOnce({
                success: true,
                user: {
                    id: 'user-1',
                    email: 'user@example.com',
                },
            });

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockCookie).not.toHaveBeenCalled();
        });

        it('should not send notification if no user email', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(true);
            (OAuthUserService.completeEmailVerification as jest.Mock).mockResolvedValueOnce({
                success: true,
                sessionToken: 'session-token-123',
                user: {
                    id: 'user-1',
                },
            });

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(EmailService.sendAccountLinkingNotification).not.toHaveBeenCalled();
        });

        it('should return 500 if service throws error', async () => {
            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockRejectedValueOnce(
                new Error('Database error')
            );

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockStatus).toHaveBeenCalledWith(500);
            expect(mockJson).toHaveBeenCalledWith({
                success: false,
                message: 'Failed to complete email verification',
            });
        });

        it('should set secure cookie in production', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'production';

            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(true);
            (OAuthUserService.completeEmailVerification as jest.Mock).mockResolvedValueOnce({
                success: true,
                sessionToken: 'session-token-123',
                user: { id: 'user-1', email: 'user@example.com' },
            });

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockCookie).toHaveBeenCalledWith(
                'sessionToken',
                'session-token-123',
                expect.objectContaining({
                    secure: true,
                })
            );

            process.env.NODE_ENV = originalEnv;
        });

        it('should not set secure cookie in development', async () => {
            const originalEnv = process.env.NODE_ENV;
            process.env.NODE_ENV = 'development';

            mockRequest.body = {
                pendingId: 'pending-123',
                email: 'user@example.com',
                code: '123456',
            };

            (VerificationService.validateCode as jest.Mock).mockResolvedValueOnce(true);
            (OAuthUserService.completeEmailVerification as jest.Mock).mockResolvedValueOnce({
                success: true,
                sessionToken: 'session-token-123',
                user: { id: 'user-1', email: 'user@example.com' },
            });

            await VerificationController.validateCodeAndCompleteOAuth(
                mockRequest as Request,
                mockResponse as Response
            );

            expect(mockCookie).toHaveBeenCalledWith(
                'sessionToken',
                'session-token-123',
                expect.objectContaining({
                    secure: false,
                })
            );

            process.env.NODE_ENV = originalEnv;
        });
    });
});
