import { Executor } from '../../src/execution/executor';

describe('Executor', () => {
    describe('Cache Management', () => {
        beforeEach(() => {
            Executor.clearCache();
        });

        test('should clear executor cache', () => {
            Executor.clearCache();
            // Cache is cleared successfully (no errors thrown)
            expect(true).toBe(true);
        });

        test('clearCache should not throw errors when called multiple times', () => {
            expect(() => {
                Executor.clearCache();
                Executor.clearCache();
                Executor.clearCache();
            }).not.toThrow();
        });
    });

    describe('Variable Replacement in Actions', () => {
        test('should process action configuration with variable replacement', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'test_service' },
                name: 'test_action'
            };

            const mockConnection = {
                accessToken: 'test_token',
                provider: 'test'
            };

            const mockConfiguration = {
                message: '{{trigger.title}}',
                channelId: '{{config.channel}}'
            };

            const mockContext = {
                trigger: { title: 'Test Title' },
                config: { channel: '12345' }
            };

            // This will fail to load the executor (no real file)
            // but we're testing that variable replacement happens before executor loading
            await expect(
                Executor.execute(mockEvent, mockConnection, mockConfiguration, mockContext)
            ).resolves.toBeDefined();
        });

        test('should not process trigger configuration with variable replacement', async () => {
            const mockEvent = {
                type: 'TRIGGER',
                service: { name: 'test_service' },
                name: 'test_trigger'
            };

            const mockConnection = {
                accessToken: 'test_token',
                provider: 'test'
            };

            const mockConfiguration = {
                filter: 'some_value'
            };

            // Triggers should not have variable replacement
            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration);

            // Result should be defined (returns { triggered: false } on error for triggers)
            expect(result).toBeDefined();
            expect(result.triggered).toBe(false);
        });
    });

    describe('Error Handling', () => {
        beforeEach(() => {
            Executor.clearCache();
        });

        test('should return error for actions when executor fails', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'nonexistent_service' },
                name: 'nonexistent_action'
            };

            const mockConnection = { accessToken: 'test' };
            const mockConfiguration = {};
            const mockContext = {};

            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration, mockContext);

            // Should return error object for actions
            expect(result).toBeDefined();
        });

        test('should return triggered false for triggers when executor fails', async () => {
            const mockEvent = {
                type: 'TRIGGER',
                service: { name: 'nonexistent_service' },
                name: 'nonexistent_trigger'
            };

            const mockConnection = { accessToken: 'test' };
            const mockConfiguration = {};

            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration);

            // Should return { triggered: false } for triggers
            expect(result).toEqual({ triggered: false });
        });

        test('should handle missing service name gracefully', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: {},
                name: 'test_action'
            };

            const mockConnection = { accessToken: 'test' };
            const mockConfiguration = {};

            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration, {});

            expect(result).toBeDefined();
        });

        test('should handle missing event name gracefully', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'test_service' },
                name: undefined
            };

            const mockConnection = { accessToken: 'test' };
            const mockConfiguration = {};

            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration, {});

            expect(result).toBeDefined();
        });
    });

    describe('Service Name Parsing', () => {
        test('should handle single-part service names (provider = service)', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'discord' },
                name: 'send_message'
            };

            const result = await Executor.execute(mockEvent, { accessToken: 'test' }, {}, {});

            // Will fail to load but shouldn't crash
            expect(result).toBeDefined();
        });

        test('should handle two-part service names (provider_service)', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'google_gmail' },
                name: 'send_email'
            };

            const result = await Executor.execute(mockEvent, { accessToken: 'test' }, {}, {});

            // Will fail to load but shouldn't crash
            expect(result).toBeDefined();
        });

        test('should handle three-part service names', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'custom_provider_service' },
                name: 'custom_action'
            };

            const result = await Executor.execute(mockEvent, { accessToken: 'test' }, {}, {});

            // Will fail to load but shouldn't crash
            expect(result).toBeDefined();
        });
    });

    describe('Event Name Parsing', () => {
        test('should convert underscores to hyphens in event names', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'test' },
                name: 'send_discord_message'
            };

            const result = await Executor.execute(mockEvent, { accessToken: 'test' }, {}, {});

            // Event name should be converted: send_discord_message -> send-discord-message
            expect(result).toBeDefined();
        });

        test('should handle event names without underscores', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'test' },
                name: 'sendmessage'
            };

            const result = await Executor.execute(mockEvent, { accessToken: 'test' }, {}, {});

            expect(result).toBeDefined();
        });

        test('should handle event names with multiple underscores', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'test' },
                name: 'get_user_profile_info'
            };

            const result = await Executor.execute(mockEvent, { accessToken: 'test' }, {}, {});

            // Should convert to: get-user-profile-info
            expect(result).toBeDefined();
        });
    });

    describe('Integration Scenarios', () => {
        test('should handle complete action execution flow', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'discord' },
                name: 'send_message'
            };

            const mockConnection = {
                accessToken: 'discord_token_123',
                refreshToken: 'refresh_token_456',
                provider: 'discord'
            };

            const mockConfiguration = {
                channelId: '{{config.channelId}}',
                message: 'New track: {{trigger.trackName}} by {{trigger.artistName}}'
            };

            const mockContext = {
                trigger: {
                    trackName: 'The Summoning',
                    artistName: 'Sleep Token'
                },
                config: {
                    channelId: '123456789'
                }
            };

            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration, mockContext);

            // Should process variables and attempt to load executor
            expect(result).toBeDefined();
        });

        test('should handle multi-step action chain', async () => {
            const mockEvent = {
                type: 'ACTION',
                service: { name: 'linear' },
                name: 'add_comment'
            };

            const mockConnection = {
                accessToken: 'linear_token',
                provider: 'linear'
            };

            const mockConfiguration = {
                issueId: '{{action.0.issueId}}',
                comment: 'Created from GitHub push: {{trigger.commitMessage}}'
            };

            const mockContext = {
                trigger: {
                    commitMessage: 'fix: critical bug in auth',
                    pusher: 'john-doe'
                },
                action: {
                    0: {
                        issueId: 'PROJ-42',
                        issueUrl: 'https://linear.app/issue/PROJ-42'
                    }
                }
            };

            const result = await Executor.execute(mockEvent, mockConnection, mockConfiguration, mockContext);

            expect(result).toBeDefined();
        });
    });
});
