import { Request, Response } from 'express';

// Set environment variables BEFORE any imports
process.env.JWT_SECRET = 'test-secret';
process.env.CONFIG_DIR = '/mock/config';
process.env.PROJECT_ROOT = '/mock/dist';

// Mock OAuthService before it gets imported
const mockGenerateAuthUrl = jest.fn();
const mockHandleCallback = jest.fn();
const mockGetOauthConnectionsByUserId = jest.fn();

jest.mock('../../../src/auth/services/oauth.service', () => {
    return {
        OAuthService: jest.fn().mockImplementation(() => ({
            generateAuthUrl: mockGenerateAuthUrl,
            handleCallback: mockHandleCallback,
            getOauthConnectionsByUserId: mockGetOauthConnectionsByUserId,
        }))
    };
});

// Mock jwt
const mockJwtSign = jest.fn();
const mockJwtVerify = jest.fn();
jest.mock('jsonwebtoken', () => ({
    sign: mockJwtSign,
    verify: mockJwtVerify,
}));

// Mock env
jest.mock('../../../src/env', () => ({
    env: {
        FRONTEND_URL: 'http://localhost:8081',
        CONFIG_DIR: '/mock/config',
        PROJECT_ROOT: '/mock/dist',
        APP_URL: 'http://localhost:8080'
    }
}));

// NOW import the controller (after all mocks are set up)
import { OauthController } from '../../../src/auth/controllers/oauth.controller';

describe('OauthController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();

        mockRequest = {
            body: {},
            params: {},
            query: {},
            cookies: {}
        };

        mockResponse = {
            json: jest.fn().mockReturnThis(),
            status: jest.fn().mockReturnThis(),
            redirect: jest.fn().mockReturnThis(),
            cookie: jest.fn().mockReturnThis(),
            locals: {}
        };
    });

    describe('authLoginHandler', () => {
        it('should generate auth URL successfully', async () => {
            const provider = 'github';
            const redirectUrl = 'http://localhost:8081/auth/callback';
            const authUrl = 'https://github.com/login/oauth/authorize?client_id=123';

            mockRequest.body = { provider, redirectUrl };
            mockGenerateAuthUrl.mockResolvedValue(authUrl);

            await OauthController.authLoginHandler(mockRequest as Request, mockResponse as Response);

            expect(mockGenerateAuthUrl).toHaveBeenCalledWith(provider, redirectUrl);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                authUrl
            });
        });

        it('should handle missing provider', async () => {
            mockRequest.body = { redirectUrl: 'http://localhost:8081/auth/callback' };
            mockGenerateAuthUrl.mockRejectedValue(new Error('Provider is required'));

            await OauthController.authLoginHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Provider is required'
            });
        });

        it('should handle invalid provider', async () => {
            mockRequest.body = { provider: 'invalid-provider', redirectUrl: 'http://localhost:8081' };
            mockGenerateAuthUrl.mockRejectedValue(new Error('Provider not found'));

            await OauthController.authLoginHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Provider not found'
            });
        });

        it('should handle service errors gracefully', async () => {
            mockRequest.body = { provider: 'github', redirectUrl: 'http://localhost:8081' };
            mockGenerateAuthUrl.mockRejectedValue(new Error('Database error'));

            await OauthController.authLoginHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Database error'
            });
        });
    });

    describe('oauthCallbackHandler', () => {
        it('should handle successful OAuth callback', async () => {
            const provider = 'github';
            const code = 'auth-code-123';
            const state = 'state-token-456';

            mockRequest.params = { provider };
            mockRequest.query = { code, state };
            mockRequest.cookies = {};

            mockHandleCallback.mockResolvedValue({
                success: true,
                message: 'Login successful',
                user: { id: 1, name: 'Test', surname: 'User', email: 'user@example.com' }
            });

            mockJwtSign.mockReturnValue('jwt-token-123');

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            expect(mockHandleCallback).toHaveBeenCalledWith(provider, code, state, undefined);
            expect(mockJwtSign).toHaveBeenCalledWith(
                { id: 1, email: 'user@example.com' },
                'test-secret',
                { expiresIn: '60m' }
            );
            expect(mockResponse.redirect).toHaveBeenCalledWith(
                expect.stringContaining('http://localhost:8081/auth/callback?token=')
            );
        });

        it('should handle callback with existing session', async () => {
            const provider = 'discord';
            const code = 'auth-code-123';
            const state = 'state-token-456';
            const sessionToken = 'existing-session-token';

            mockRequest.params = { provider };
            mockRequest.query = { code, state };
            mockRequest.cookies = { sessionToken };

            mockJwtVerify.mockReturnValue({ id: 5 });

            mockHandleCallback.mockResolvedValue({
                success: true,
                message: 'Successfully linked Discord account'
            });

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            expect(mockJwtVerify).toHaveBeenCalledWith(sessionToken, 'test-secret');
            expect(mockHandleCallback).toHaveBeenCalledWith(provider, code, state, 5);
            expect(mockResponse.redirect).toHaveBeenCalledWith(
                expect.stringContaining('http://localhost:8081/settings?message=')
            );
        });

        it('should handle OAuth authorization error', async () => {
            const provider = 'google';
            mockRequest.params = { provider };
            mockRequest.query = { error: 'access_denied', state: 'state-123' };

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.redirect).toHaveBeenCalledWith(
                expect.stringContaining('http://localhost:8081/auth/callback?error=')
            );
            expect(mockResponse.redirect).toHaveBeenCalledWith(
                expect.stringContaining('access_denied')
            );
        });

        it('should handle missing code parameter', async () => {
            const provider = 'spotify';
            mockRequest.params = { provider };
            mockRequest.query = { state: 'state-123' };

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            const redirectUrl = (mockResponse.redirect as jest.Mock).mock.calls[0][0];
            expect(redirectUrl).toContain('http://localhost:8081/auth/callback?error=');
            expect(redirectUrl).toContain('Missing%20required%20OAuth%20parameters');
        });

        it('should handle missing state parameter', async () => {
            const provider = 'twitch';
            mockRequest.params = { provider };
            mockRequest.query = { code: 'auth-code-123' };

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.redirect).toHaveBeenCalledWith(
                expect.stringContaining('http://localhost:8081/auth/callback?error=')
            );
        });

        it('should handle failed OAuth service callback', async () => {
            const provider = 'github';
            mockRequest.params = { provider };
            mockRequest.query = { code: 'auth-code', state: 'state-token' };

            mockHandleCallback.mockResolvedValue({
                success: false,
                message: 'Invalid state token'
            });

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            const redirectUrl = (mockResponse.redirect as jest.Mock).mock.calls[0][0];
            expect(redirectUrl).toContain('http://localhost:8081/auth/callback?error=');
            expect(redirectUrl).toContain('Invalid%20state%20token');
        });

        it('should handle invalid session token gracefully', async () => {
            const provider = 'github';
            mockRequest.params = { provider };
            mockRequest.query = { code: 'auth-code', state: 'state-token' };
            mockRequest.cookies = { sessionToken: 'invalid-token' };

            mockJwtVerify.mockImplementation(() => {
                throw new Error('Invalid token');
            });

            mockHandleCallback.mockResolvedValue({
                success: true,
                user: { id: 1, name: 'Test', surname: 'User', email: 'user@example.com' }
            });

            mockJwtSign.mockReturnValue('new-jwt-token');

            await OauthController.oauthCallbackHandler(mockRequest as Request, mockResponse as Response);

            expect(mockHandleCallback).toHaveBeenCalledWith(provider, 'auth-code', 'state-token', undefined);
        });
    });

    describe('oauthMobileExchangeHandler', () => {
        it('should handle mobile OAuth exchange successfully', async () => {
            const provider = 'github';
            const code = 'mobile-code-123';
            const state = 'state-456';

            mockRequest.body = { provider, code, state };
            mockResponse.locals = {};

            mockHandleCallback.mockResolvedValue({
                success: true,
                message: 'Login successful',
                user: { id: 10, name: 'Mobile', surname: 'User', email: 'mobile@example.com' }
            });

            mockJwtSign.mockReturnValue('mobile-jwt-token');

            await OauthController.oauthMobileExchangeHandler(mockRequest as Request, mockResponse as Response);

            expect(mockHandleCallback).toHaveBeenCalledWith(provider, code, state, undefined);
            expect(mockJwtSign).toHaveBeenCalledWith(
                { id: 10, email: 'mobile@example.com' },
                'test-secret',
                { expiresIn: '60m' }
            );
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                token: 'mobile-jwt-token',
                user: { id: 10, name: 'Mobile', surname: 'User', email: 'mobile@example.com' }
            });
        });

        it('should handle account linking for mobile', async () => {
            const provider = 'discord';
            const code = 'mobile-code-123';
            const state = 'state-456';

            mockRequest.body = { provider, code, state };
            mockResponse.locals = { user: { id: 5 } };

            mockHandleCallback.mockResolvedValue({
                success: true,
                message: 'Successfully linked Discord account'
            });

            await OauthController.oauthMobileExchangeHandler(mockRequest as Request, mockResponse as Response);

            expect(mockHandleCallback).toHaveBeenCalledWith(provider, code, state, 5);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                message: 'Successfully linked Discord account',
                linked: true
            });
        });

        it('should handle missing parameters', async () => {
            mockRequest.body = { provider: 'github' };
            mockResponse.locals = {};

            await OauthController.oauthMobileExchangeHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: expect.stringContaining('Required OAuth parameters missing (provider, code, state)')
            });
        });

        it('should handle OAuth failure for mobile', async () => {
            mockRequest.body = { provider: 'spotify', code: 'code', state: 'state' };
            mockResponse.locals = {};

            mockHandleCallback.mockResolvedValue({
                success: false,
                message: 'Invalid authorization code'
            });

            await OauthController.oauthMobileExchangeHandler(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: expect.stringContaining('Invalid authorization code')
            });
        });
    });

    describe('setTokenFromOAuth', () => {
        it('should set cookie from valid token', async () => {
            const token = 'valid-jwt-token';
            mockRequest.body = { token };

            mockJwtVerify.mockReturnValue({ id: 1, email: 'user@example.com' });

            await OauthController.setTokenFromOAuth(mockRequest as Request, mockResponse as Response);

            expect(mockJwtVerify).toHaveBeenCalledWith(token, 'test-secret');
            expect(mockResponse.cookie).toHaveBeenCalledWith('sessionToken', token, {
                httpOnly: true,
                secure: true,
                partitioned: true,
                sameSite: 'none'
            });
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                message: 'Session set'
            });
        });

        it('should reject missing token', async () => {
            mockRequest.body = {};

            await OauthController.setTokenFromOAuth(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided'
            });
        });

        it('should reject invalid token type', async () => {
            mockRequest.body = { token: 123 };

            await OauthController.setTokenFromOAuth(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'No token provided'
            });
        });

        it('should reject invalid JWT', async () => {
            const token = 'invalid-jwt';
            mockRequest.body = { token };

            mockJwtVerify.mockImplementation(() => {
                throw new Error('Invalid signature');
            });

            await OauthController.setTokenFromOAuth(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Invalid token'
            });
        });

        it('should reject expired JWT', async () => {
            const token = 'expired-jwt';
            mockRequest.body = { token };

            mockJwtVerify.mockImplementation(() => {
                throw new Error('jwt expired');
            });

            await OauthController.setTokenFromOAuth(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Invalid token'
            });
        });
    });

    describe('getOauthConnectionfromUser', () => {
        it('should return user OAuth connections', async () => {
            const userId = 1;
            mockResponse.locals = { user: { id: userId } };

            const connections = [
                { id: 1, providerId: 'github', username: 'testuser' },
                { id: 2, providerId: 'discord', username: 'discorduser#1234' }
            ];

            mockGetOauthConnectionsByUserId.mockResolvedValue({
                success: true,
                result: connections as any
            });

            await OauthController.getOauthConnectionfromUser(mockRequest as Request, mockResponse as Response);

            expect(mockGetOauthConnectionsByUserId).toHaveBeenCalledWith(userId);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                result: connections
            });
        });

        it('should handle no connections found', async () => {
            const userId = 5;
            mockResponse.locals = { user: { id: userId } };

            mockGetOauthConnectionsByUserId.mockResolvedValue({
                success: true,
                result: []
            });

            await OauthController.getOauthConnectionfromUser(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                result: []
            });
        });

        it('should handle service error', async () => {
            const userId = 1;
            mockResponse.locals = { user: { id: userId } };

            mockGetOauthConnectionsByUserId.mockResolvedValue({
                success: false,
                message: 'Database connection error'
            });

            await OauthController.getOauthConnectionfromUser(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Database connection error'
            });
        });

        it('should handle unexpected errors', async () => {
            const userId = 1;
            mockResponse.locals = { user: { id: userId } };

            mockGetOauthConnectionsByUserId.mockRejectedValue(new Error('Unexpected error'));

            await OauthController.getOauthConnectionfromUser(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(500);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: false,
                message: 'Unexpected error'
            });
        });
    });
});
