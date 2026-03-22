import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

// Set JWT_SECRET before importing middleware
process.env.JWT_SECRET = 'test-secret-key';

import { authMiddleware } from '../../src/middleware/auth.middleware';

describe('authMiddleware', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;

    beforeEach(() => {
        jest.clearAllMocks();

        mockRequest = {
            headers: {},
            cookies: {},
        };

        mockResponse = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            locals: {},
        };

        mockNext = jest.fn();
    });

    describe('Token from Authorization header', () => {
        it('should authenticate valid Bearer token', () => {
            const payload = { id: 1, email: 'user@example.com' };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(payload);
        });

        it('should reject invalid Bearer token', () => {
            mockRequest.headers = {
                authorization: 'Bearer invalid-token',
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'token invalid or expired',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject expired Bearer token', () => {
            const payload = { id: 1, email: 'user@example.com' };
            const token = jwt.sign(payload, 'test-secret-key', { expiresIn: '-1s' });

            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'token invalid or expired',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle malformed Authorization header', () => {
            mockRequest.headers = {
                authorization: 'InvalidFormat token123',
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle Authorization header without Bearer prefix', () => {
            const payload = { id: 1, email: 'user@example.com' };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.headers = {
                authorization: token, // Missing "Bearer " prefix
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('Token from cookies', () => {
        it('should authenticate valid cookie token', () => {
            const payload = { id: 2, email: 'cookie@example.com' };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.cookies = {
                sessionToken: token,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(payload);
        });

        it('should reject invalid cookie token', () => {
            mockRequest.cookies = {
                sessionToken: 'invalid-cookie-token',
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'token invalid or expired',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject expired cookie token', () => {
            const payload = { id: 2, email: 'cookie@example.com' };
            const token = jwt.sign(payload, 'test-secret-key', { expiresIn: '-1s' });

            mockRequest.cookies = {
                sessionToken: token,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'token invalid or expired',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('Token priority', () => {
        it('should prioritize Authorization header over cookie', () => {
            const headerPayload = { id: 1, email: 'header@example.com' };
            const cookiePayload = { id: 2, email: 'cookie@example.com' };

            const headerToken = jwt.sign(headerPayload, 'test-secret-key');
            const cookieToken = jwt.sign(cookiePayload, 'test-secret-key');

            mockRequest.headers = {
                authorization: `Bearer ${headerToken}`,
            };
            mockRequest.cookies = {
                sessionToken: cookieToken,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(headerPayload);
            expect(mockResponse.locals?.user).not.toMatchObject(cookiePayload);
        });

        it('should fallback to cookie if Authorization header is invalid', () => {
            const cookiePayload = { id: 2, email: 'cookie@example.com' };
            const cookieToken = jwt.sign(cookiePayload, 'test-secret-key');

            mockRequest.headers = {
                authorization: 'InvalidFormat', // Invalid header
            };
            mockRequest.cookies = {
                sessionToken: cookieToken,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(cookiePayload);
        });
    });

    describe('No token provided', () => {
        it('should reject request with no token at all', () => {
            mockRequest.headers = {};
            mockRequest.cookies = {};

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject request with empty Authorization header', () => {
            mockRequest.headers = {
                authorization: '',
            };
            mockRequest.cookies = {};

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject request with only "Bearer " in Authorization', () => {
            mockRequest.headers = {
                authorization: 'Bearer ',
            };
            mockRequest.cookies = {};

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('Token payload', () => {
        it('should extract user ID from token payload', () => {
            const payload = { id: 42, email: 'user@example.com', role: 'admin' };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(payload);
            expect(mockResponse.locals?.user.id).toBe(42);
        });

        it('should preserve all token payload fields', () => {
            const payload = {
                id: 1,
                email: 'test@example.com',
                name: 'Test User',
                customField: 'custom value',
            };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(payload);
        });
    });

    describe('Edge cases', () => {
        it('should handle undefined cookies object', () => {
            const payload = { id: 1, email: 'user@example.com' };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };
            mockRequest.cookies = undefined;

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.locals?.user).toMatchObject(payload);
        });

        it('should handle null sessionToken in cookies', () => {
            mockRequest.headers = {};
            mockRequest.cookies = {
                sessionToken: null as any,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle token signed with different secret', () => {
            const payload = { id: 1, email: 'user@example.com' };
            const token = jwt.sign(payload, 'different-secret');

            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'token invalid or expired',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle malformed JWT', () => {
            mockRequest.headers = {
                authorization: 'Bearer not.a.jwt',
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'token invalid or expired',
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should handle token with special characters in Bearer', () => {
            const payload = { id: 1, email: 'user@example.com' };
            const token = jwt.sign(payload, 'test-secret-key');

            mockRequest.headers = {
                authorization: `Bearer  ${token}`, // Extra space
            };

            authMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

            // Should fail because of the extra space
            expect(mockResponse.status).toHaveBeenCalledWith(401);
        });
    });
});
