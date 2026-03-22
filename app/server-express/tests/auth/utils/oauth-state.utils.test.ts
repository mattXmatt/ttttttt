import { OAuthStateUtils } from '../../../src/auth/utils/oauth-state.utils';
import { OAuthType } from '@prisma/client';

describe('OAuthStateUtils', () => {
    describe('generate', () => {
        test('should generate valid state string', () => {
            const state = OAuthStateUtils.generate('github');

            expect(state).toBeDefined();
            expect(typeof state).toBe('string');
            expect(state.length).toBeGreaterThan(0);
        });

        test('should include provider in generated state', () => {
            const state = OAuthStateUtils.generate('discord');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.provider).toBe('discord');
        });

        test('should include CSRF token in generated state', () => {
            const state = OAuthStateUtils.generate('github');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.csrfToken).toBeDefined();
            expect(typeof parsed.csrfToken).toBe('string');
            expect(parsed.csrfToken.length).toBeGreaterThan(0);
        });

        test('should include timestamp in generated state', () => {
            const before = Date.now();
            const state = OAuthStateUtils.generate('google');
            const after = Date.now();

            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.timestamp).toBeDefined();
            expect(parsed.timestamp).toBeGreaterThanOrEqual(before);
            expect(parsed.timestamp).toBeLessThanOrEqual(after);
        });

        test('should use default redirect URL when not provided', () => {
            const state = OAuthStateUtils.generate('spotify');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.redirectUrl).toBe('/dashboard');
        });

        test('should use custom redirect URL when provided', () => {
            const customUrl = '/custom/redirect';
            const state = OAuthStateUtils.generate('notion', customUrl);
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.redirectUrl).toBe(customUrl);
        });

        test('should use AUTH type by default', () => {
            const state = OAuthStateUtils.generate('slack');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.type).toBe('AUTH');
        });

        test('should use custom OAuth type when provided', () => {
            const state = OAuthStateUtils.generate('trello', undefined, 'SERVICE');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.type).toBe('SERVICE');
        });

        test('should include service ID when provided', () => {
            const serviceId = 'service-123';
            const state = OAuthStateUtils.generate('reddit', undefined, 'SERVICE', serviceId);
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.serviceId).toBe(serviceId);
        });

        test('should generate different CSRF tokens for multiple calls', () => {
            const state1 = OAuthStateUtils.generate('github');
            const state2 = OAuthStateUtils.generate('github');

            const decoded1 = Buffer.from(state1, 'base64url').toString();
            const decoded2 = Buffer.from(state2, 'base64url').toString();
            const parsed1 = JSON.parse(decoded1);
            const parsed2 = JSON.parse(decoded2);

            expect(parsed1.csrfToken).not.toBe(parsed2.csrfToken);
        });

        test('should generate different states for different providers', () => {
            const githubState = OAuthStateUtils.generate('github');
            const discordState = OAuthStateUtils.generate('discord');

            expect(githubState).not.toBe(discordState);
        });
    });

    describe('validate', () => {
        test('should validate correctly generated state', () => {
            const provider = 'github';
            const state = OAuthStateUtils.generate(provider);

            const validated = OAuthStateUtils.validate(state, provider);

            expect(validated).toBeDefined();
            expect(validated.provider).toBe(provider);
            expect(validated.csrfToken).toBeDefined();
            expect(validated.timestamp).toBeDefined();
        });

        test('should throw error for invalid base64url format', () => {
            const invalidState = 'not-valid-base64url!!!';

            expect(() => {
                OAuthStateUtils.validate(invalidState, 'github');
            }).toThrow('Invalid state parameter format');
        });

        test('should throw error for malformed JSON', () => {
            const invalidJson = Buffer.from('not valid json', 'utf-8').toString('base64url');

            expect(() => {
                OAuthStateUtils.validate(invalidJson, 'github');
            }).toThrow('Invalid state parameter format');
        });

        test('should throw error for provider mismatch', () => {
            const state = OAuthStateUtils.generate('github');

            expect(() => {
                OAuthStateUtils.validate(state, 'discord');
            }).toThrow('Provider mismatch in state parameter');
        });

        test('should throw error for expired state', () => {
            const state = OAuthStateUtils.generate('google');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            parsed.timestamp = Date.now() - (11 * 60 * 1000);

            const expiredState = Buffer.from(JSON.stringify(parsed)).toString('base64url');

            expect(() => {
                OAuthStateUtils.validate(expiredState, 'google');
            }).toThrow('State parameter has expired');
        });

        test('should throw error for missing CSRF token', () => {
            const invalidData = {
                provider: 'spotify',
                redirectUrl: '/dashboard',
                timestamp: Date.now(),
                type: 'AUTH' as OAuthType
            };
            const invalidState = Buffer.from(JSON.stringify(invalidData)).toString('base64url');

            expect(() => {
                OAuthStateUtils.validate(invalidState, 'spotify');
            }).toThrow('Invalid state parameter structure');
        });

        test('should throw error for missing provider', () => {
            const invalidData = {
                csrfToken: 'abc123',
                redirectUrl: '/dashboard',
                timestamp: Date.now(),
                type: 'AUTH' as OAuthType
            };
            const invalidState = Buffer.from(JSON.stringify(invalidData)).toString('base64url');

            expect(() => {
                OAuthStateUtils.validate(invalidState, 'notion');
            }).toThrow('Provider mismatch in state parameter');
        });

        test('should validate state within expiration window', () => {
            const provider = 'slack';
            const state = OAuthStateUtils.generate(provider);

            const validated = OAuthStateUtils.validate(state, provider);

            expect(validated.provider).toBe(provider);
        });

        test('should preserve redirect URL in validated state', () => {
            const redirectUrl = '/custom/page';
            const state = OAuthStateUtils.generate('trello', redirectUrl);

            const validated = OAuthStateUtils.validate(state, 'trello');

            expect(validated.redirectUrl).toBe(redirectUrl);
        });

        test('should preserve OAuth type in validated state', () => {
            const type = 'SERVICE' as OAuthType;
            const state = OAuthStateUtils.generate('reddit', undefined, type);

            const validated = OAuthStateUtils.validate(state, 'reddit');

            expect(validated.type).toBe(type);
        });

        test('should preserve service ID in validated state', () => {
            const serviceId = 'service-456';
            const state = OAuthStateUtils.generate('dropbox', undefined, 'SERVICE', serviceId);

            const validated = OAuthStateUtils.validate(state, 'dropbox');

            expect(validated.serviceId).toBe(serviceId);
        });
    });

    describe('Integration Scenarios', () => {
        test('should handle complete OAuth flow cycle', () => {
            const provider = 'github';
            const redirectUrl = '/dashboard/integrations';
            const type = 'SERVICE' as OAuthType;
            const serviceId = 'github-service-123';

            const generatedState = OAuthStateUtils.generate(provider, redirectUrl, type, serviceId);

            const validatedState = OAuthStateUtils.validate(generatedState, provider);

            expect(validatedState.provider).toBe(provider);
            expect(validatedState.redirectUrl).toBe(redirectUrl);
            expect(validatedState.type).toBe(type);
            expect(validatedState.serviceId).toBe(serviceId);
            expect(validatedState.csrfToken).toBeDefined();
            expect(validatedState.timestamp).toBeDefined();
        });

        test('should handle AUTH type OAuth flow', () => {
            const provider = 'discord';
            const redirectUrl = '/welcome';

            const state = OAuthStateUtils.generate(provider, redirectUrl, 'AUTH');
            const validated = OAuthStateUtils.validate(state, provider);

            expect(validated.type).toBe('AUTH');
            expect(validated.serviceId).toBeUndefined();
        });

        test('should handle SERVICE type OAuth flow', () => {
            const provider = 'linear';
            const serviceId = 'linear-service';

            const state = OAuthStateUtils.generate(provider, undefined, 'SERVICE', serviceId);
            const validated = OAuthStateUtils.validate(state, provider);

            expect(validated.type).toBe('SERVICE');
            expect(validated.serviceId).toBe(serviceId);
        });

        test('should handle multiple providers in parallel', () => {
            const providers = ['github', 'discord', 'spotify', 'notion', 'slack'];
            const states = providers.map(p => OAuthStateUtils.generate(p));

            const validated = states.map((state, index) =>
                OAuthStateUtils.validate(state, providers[index])
            );

            validated.forEach((v, index) => {
                expect(v.provider).toBe(providers[index]);
            });
        });
    });

    describe('Security', () => {
        test('should generate unique CSRF tokens', () => {
            const tokens = new Set();
            for (let i = 0; i < 100; i++) {
                const state = OAuthStateUtils.generate('github');
                const decoded = Buffer.from(state, 'base64url').toString();
                const parsed = JSON.parse(decoded);
                tokens.add(parsed.csrfToken);
            }

            expect(tokens.size).toBe(100);
        });

        test('should generate CSRF tokens with sufficient length', () => {
            const state = OAuthStateUtils.generate('google');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            expect(parsed.csrfToken.length).toBeGreaterThanOrEqual(32);
        });

        test('should not accept tampered state', () => {
            const state = OAuthStateUtils.generate('spotify');
            const decoded = Buffer.from(state, 'base64url').toString();
            const parsed = JSON.parse(decoded);

            parsed.provider = 'different-provider';

            const tamperedState = Buffer.from(JSON.stringify(parsed)).toString('base64url');

            expect(() => {
                OAuthStateUtils.validate(tamperedState, 'spotify');
            }).toThrow('Provider mismatch');
        });
    });
});
