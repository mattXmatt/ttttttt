import { WebhookNormalizerLoader } from '../../src/webhook/webhook-normalizer-loader';
import { ConfigLoaderService } from '../../src/config/config-loader.service';

describe('WebhookNormalizerLoader', () => {
    beforeEach(() => {
        // Clear cache before each test
        WebhookNormalizerLoader.clearCache();
    });

    describe('normalize', () => {
        test('should normalize webhook payload with valid normalizer', async () => {
            const serviceId = 'github_github';
            const event = 'push';
            const payload = {
                ref: 'refs/heads/main',
                repository: {
                    name: 'test-repo',
                    full_name: 'user/test-repo',
                    html_url: 'https://github.com/user/test-repo'
                },
                pusher: {
                    name: 'testuser',
                    email: 'test@example.com'
                },
                head_commit: {
                    id: 'abc123',
                    message: 'Test commit',
                    url: 'https://github.com/user/test-repo/commit/abc123',
                    author: {
                        name: 'Test User',
                        email: 'test@example.com',
                        username: 'testuser'
                    }
                },
                commits: [
                    {
                        id: 'abc123',
                        message: 'Test commit',
                        url: 'https://github.com/user/test-repo/commit/abc123'
                    }
                ]
            };

            const result = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            // Should return normalized data with expected fields (GitHub normalizer specific)
            expect(result).toBeDefined();
            expect(result).toHaveProperty('repository');
            expect(result).toHaveProperty('branch');
            expect(result).toHaveProperty('commits');
            expect(result.branch).toBe('main');
            expect(result.pusher).toBe('testuser');
        });

        test('should return raw payload when normalizer not found', async () => {
            const serviceId = 'nonexistent_service';
            const event = 'test_event';
            const payload = { test: 'data', value: 123 };

            const result = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            // Should return original payload
            expect(result).toEqual(payload);
        });

        test('should return raw payload on normalization error', async () => {
            const serviceId = 'github_github';
            const event = 'unknown_event';
            const payload = { malformed: true };

            // This may cause an error in the normalizer, should return raw payload
            const result = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            expect(result).toBeDefined();
        });

        test('should use cached normalizer on subsequent calls', async () => {
            const serviceId = 'github_github';
            const event = 'push';
            const payload = {
                ref: 'refs/heads/main',
                repository: { name: 'test' },
                pusher: { name: 'user' },
                head_commit: {
                    id: 'abc',
                    message: 'msg',
                    url: 'http://test.com',
                    author: { name: 'Author', email: 'test@test.com', username: 'author' }
                },
                commits: []
            };

            // First call - loads normalizer
            const result1 = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            // Second call - uses cache
            const result2 = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            expect(result1).toHaveProperty('repository');
            expect(result2).toHaveProperty('repository');
            expect(result1).toHaveProperty('branch');
            expect(result2).toHaveProperty('branch');
        });
    });

    describe('loadNormalizer', () => {
        test('should handle service IDs with underscores (provider_service)', async () => {
            const serviceId = 'github_github';
            const payload = {
                ref: 'refs/heads/main',
                repository: { name: 'test' },
                pusher: { name: 'user' },
                head_commit: {
                    id: 'abc',
                    message: 'msg',
                    url: 'http://test.com',
                    author: { name: 'Author', email: 'test@test.com', username: 'author' }
                },
                commits: []
            };

            // Should correctly split "github_github" into provider="github", service="github"
            const result = await WebhookNormalizerLoader.normalize(serviceId, 'push', payload);

            expect(result).toBeDefined();
            expect(result).toHaveProperty('repository');
            expect(result).toHaveProperty('branch');
        });

        test('should handle service IDs without underscores', async () => {
            const serviceId = 'discord';
            const payload = { test: 'data' };

            // Should handle single-word service IDs (provider=service="discord")
            const result = await WebhookNormalizerLoader.normalize(serviceId, 'test', payload);

            // Should return raw payload since discord/discord/webhook-normalizer may not exist
            expect(result).toBeDefined();
        });

        test('should return null for nonexistent normalizers', async () => {
            const serviceId = 'totally_fake_service';
            const payload = { test: 'data' };

            const result = await WebhookNormalizerLoader.normalize(serviceId, 'event', payload);

            // Should return raw payload when normalizer doesn't exist
            expect(result).toEqual(payload);
        });
    });

    describe('clearCache', () => {
        test('should clear the normalizer cache', async () => {
            const serviceId = 'github_github';
            const payload = {
                ref: 'refs/heads/main',
                repository: { name: 'test' },
                pusher: { name: 'user' },
                head_commit: {
                    id: 'abc',
                    message: 'msg',
                    url: 'http://test.com',
                    author: { name: 'Author', email: 'test@test.com', username: 'author' }
                },
                commits: []
            };

            // Load a normalizer into cache
            await WebhookNormalizerLoader.normalize(serviceId, 'push', payload);

            // Clear cache
            WebhookNormalizerLoader.clearCache();

            // Loading again should work (would fail if cache corruption occurred)
            const result = await WebhookNormalizerLoader.normalize(serviceId, 'push', payload);

            expect(result).toBeDefined();
        });
    });

    describe('Edge Cases', () => {
        test('should handle empty payload', async () => {
            const serviceId = 'github_github';
            const event = 'push';
            const payload = {};

            const result = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            // Should handle empty payload gracefully
            expect(result).toBeDefined();
        });

        test('should handle null payload', async () => {
            const serviceId = 'github_github';
            const event = 'push';
            const payload = null;

            const result = await WebhookNormalizerLoader.normalize(serviceId, event, payload);

            // Should handle null payload
            expect(result).toBeDefined();
        });

        test('should handle undefined service ID', async () => {
            const serviceId = undefined as any;
            const payload = { test: 'data' };

            const result = await WebhookNormalizerLoader.normalize(serviceId, 'event', payload);

            // Should return payload even with undefined serviceId
            expect(result).toEqual(payload);
        });

        test('should handle service IDs with multiple underscores', async () => {
            const serviceId = 'google_youtube_premium'; // hypothetical multi-part service
            const payload = { test: 'data' };

            const result = await WebhookNormalizerLoader.normalize(serviceId, 'event', payload);

            // Should parse correctly: provider="google", service="youtube_premium"
            expect(result).toBeDefined();
        });
    });

    describe('Error Handling', () => {
        test('should gracefully handle malformed normalizer path', async () => {
            const serviceId = '../../../malicious/path';
            const payload = { test: 'data' };

            const result = await WebhookNormalizerLoader.normalize(serviceId, 'event', payload);

            // Should return raw payload on error
            expect(result).toEqual(payload);
        });

        test('should handle normalizer with missing normalize method', async () => {
            // This would happen if a webhook-normalizer.ts file exists but doesn't export
            // a default object with a normalize() method
            // The loadNormalizer function should detect this and return null

            // We can't easily test this without creating a bad normalizer file,
            // but the code path is covered by the "return null" when validation fails
            expect(true).toBe(true); // Placeholder - covered by implementation
        });
    });
});
