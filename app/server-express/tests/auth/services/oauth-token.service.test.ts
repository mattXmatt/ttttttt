// Mock fetch globally
global.fetch = jest.fn();

import { OAuthTokenService } from '../../../src/auth/services/oauth-token.service';
import { OAuthProvider } from '../../../src/auth/interfaces/auth.interfaces';

describe('OAuthTokenService', () => {
    const createProvider = (name: string, overrides: Partial<OAuthProvider> = {}): OAuthProvider => ({
        id: name,
        name,
        clientId: `${name}-client-id`,
        clientSecret: `${name}-client-secret`,
        redirectUri: `http://localhost:8080/oauth/${name}/callback`,
        tokenUrl: `https://api.${name}.com/oauth/token`,
        userInfoUrl: `https://api.${name}.com/user`,
        scope: [],
        authorizationUrl: `https://api.${name}.com/oauth/authorize`,
        ...overrides,
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('exchange - Standard OAuth Flow', () => {
        it('should exchange code for tokens with standard OAuth', async () => {
            const provider = createProvider('github', {
                tokenUrl: 'https://github.com/login/oauth/access_token',
                scope: ['read:user'],
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({
                    access_token: 'access-token-123',
                    refresh_token: 'refresh-token-456',
                    expires_in: 3600,
                    token_type: 'Bearer',
                }),
            });

            const result = await OAuthTokenService.exchange(provider, 'auth-code-123');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            const body = callArgs.body.toString();
            expect(body).toContain('client_id=github-client-id');
            expect(body).toContain('client_secret=github-client-secret');
            expect(body).toContain('code=auth-code-123');
            expect(body).toContain('grant_type=authorization_code');
            expect(result.access_token).toBe('access-token-123');
        });
    });

    describe('exchange - Basic Auth Flow (Reddit, Spotify, Notion)', () => {
        it('should use Basic Auth for Reddit', async () => {
            const provider = createProvider('reddit', {
                tokenUrl: 'https://www.reddit.com/api/v1/access_token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({
                    access_token: 'reddit-token',
                    token_type: 'bearer',
                    expires_in: 3600,
                }),
            });

            await OAuthTokenService.exchange(provider, 'reddit-code');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            expect(callArgs.headers['Authorization']).toContain('Basic ');

            const base64Credentials = callArgs.headers['Authorization'].replace('Basic ', '');
            const credentials = Buffer.from(base64Credentials, 'base64').toString();
            expect(credentials).toBe('reddit-client-id:reddit-client-secret');
        });

        it('should use Basic Auth for Spotify', async () => {
            const provider = createProvider('spotify', {
                tokenUrl: 'https://accounts.spotify.com/api/token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ access_token: 'spotify-token' }),
            });

            await OAuthTokenService.exchange(provider, 'code');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            expect(callArgs.headers['Authorization']).toContain('Basic ');
        });

        it('should use Basic Auth for Notion', async () => {
            const provider = createProvider('notion', {
                tokenUrl: 'https://api.notion.com/v1/oauth/token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ access_token: 'notion-token' }),
            });

            await OAuthTokenService.exchange(provider, 'code');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            expect(callArgs.headers['Authorization']).toContain('Basic ');
        });
    });

    describe('exchange - PKCE Flow (Dropbox)', () => {
        it('should use PKCE for Dropbox', async () => {
            const provider = createProvider('dropbox', {
                tokenUrl: 'https://api.dropboxapi.com/oauth2/token',
            });

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ access_token: 'dropbox-token' }),
            });

            await OAuthTokenService.exchange(provider, 'code', 'code-verifier');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            const body = callArgs.body.toString();
            expect(body).toContain('code_verifier=code-verifier');
            expect(callArgs.headers['Authorization']).toBeUndefined();
        });

        it('should throw error if code_verifier missing for Dropbox', async () => {
            const provider = createProvider('dropbox');

            await expect(
                OAuthTokenService.exchange(provider, 'code', undefined)
            ).rejects.toThrow('PKCE flow failed: code_verifier is missing for dropbox');
        });
    });

    describe('Error Handling', () => {
        it('should throw error if token exchange fails', async () => {
            const provider = createProvider('github');

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: false,
                status: 400,
                statusText: 'Bad Request',
                text: async () => 'Invalid code',
            });

            await expect(
                OAuthTokenService.exchange(provider, 'invalid-code')
            ).rejects.toThrow('Token exchange failed for github: 400 Bad Request');
        });

        it('should include error body in error message', async () => {
            const provider = createProvider('discord');

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: false,
                status: 401,
                statusText: 'Unauthorized',
                text: async () => JSON.stringify({ error: 'invalid_client' }),
            });

            await expect(
                OAuthTokenService.exchange(provider, 'code')
            ).rejects.toThrow('invalid_client');
        });

        it('should handle network errors', async () => {
            const provider = createProvider('github');

            (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

            await expect(
                OAuthTokenService.exchange(provider, 'code')
            ).rejects.toThrow('Network error');
        });
    });

    describe('Request Headers', () => {
        it('should include User-Agent header', async () => {
            const provider = createProvider('github');

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ access_token: 'token' }),
            });

            await OAuthTokenService.exchange(provider, 'code');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            expect(callArgs.headers['User-Agent']).toBe('Area/1.0');
        });

        it('should include Accept and Content-Type headers', async () => {
            const provider = createProvider('github');

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({ access_token: 'token' }),
            });

            await OAuthTokenService.exchange(provider, 'code');

            const callArgs = (global.fetch as jest.Mock).mock.calls[0][1];
            expect(callArgs.headers['Accept']).toBe('application/json');
            expect(callArgs.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
        });
    });

    describe('Token Response Handling', () => {
        it('should return all token response fields', async () => {
            const provider = createProvider('github');

            const mockResponse = {
                access_token: 'access-token',
                refresh_token: 'refresh-token',
                expires_in: 7200,
                token_type: 'Bearer',
                scope: 'repo user',
            };

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => mockResponse,
            });

            const result = await OAuthTokenService.exchange(provider, 'code');

            expect(result).toEqual(mockResponse);
        });

        it('should handle response without refresh_token', async () => {
            const provider = createProvider('github');

            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => ({
                    access_token: 'access-token',
                    token_type: 'Bearer',
                }),
            });

            const result = await OAuthTokenService.exchange(provider, 'code');

            expect(result.access_token).toBe('access-token');
            expect(result.refresh_token).toBeUndefined();
        });
    });
});
