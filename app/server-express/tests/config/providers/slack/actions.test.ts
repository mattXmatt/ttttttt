import { SendMessageAction } from '../../../../src/config/providers/slack/slack/actions/send-message';
import { AddReactionAction } from '../../../../src/config/providers/slack/slack/actions/add-reaction';

// Mock global fetch
global.fetch = jest.fn();

describe('Slack Actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('SendMessageAction', () => {
        const action = new SendMessageAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = { channel: 'C123456', text: 'Hello' };
                expect(() => action.validateConfig(config, ['channel', 'text'])).not.toThrow();
            });

            test('should throw error when channel is missing', () => {
                const config = { text: 'Hello' };
                expect(() => action.validateConfig(config, ['channel', 'text']))
                    .toThrow('Missing required config field: channel');
            });

            test('should throw error when text is missing', () => {
                const config = { channel: 'C123456' };
                expect(() => action.validateConfig(config, ['channel', 'text']))
                    .toThrow('Missing required config field: text');
            });
        });

        describe('execute', () => {
            test('should send message successfully', async () => {
                const mockResponse = {
                    ok: true,
                    ts: '1234567890.123456',
                    channel: 'C123456'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    text: 'Hello, Slack!'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    messageId: '1234567890.123456'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://slack.com/api/chat.postMessage',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            channel: 'C123456',
                            text: 'Hello, Slack!'
                        })
                    }
                );
            });

            test('should handle unsuccessful Slack API response', async () => {
                const mockResponse = {
                    ok: false,
                    error: 'channel_not_found'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C999999',
                    text: 'Test'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(false);
                expect(result.messageId).toBe('');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    channel: 'C123456',
                    text: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Slack OAuth connection required');
            });

            test('should throw error when HTTP request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401,
                    text: async () => 'Unauthorized'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = {
                    channel: 'C123456',
                    text: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to send message: 401 - Unauthorized');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    text: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network error');
            });

            test('should send message with special characters', async () => {
                const mockResponse = {
                    ok: true,
                    ts: '1234567890.123456'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    text: 'Hello @channel! Check this: https://example.com '
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.text).toBe('Hello @channel! Check this: https://example.com ');
            });
        });
    });

    describe('AddReactionAction', () => {
        const action = new AddReactionAction();

        describe('validateConfig', () => {
            test('should pass validation with all required fields', () => {
                const config = {
                    channel: 'C123456',
                    timestamp: '1234567890.123456',
                    name: 'thumbsup'
                };
                expect(() => action.validateConfig(config, ['channel', 'timestamp', 'name'])).not.toThrow();
            });

            test('should throw error when channel is missing', () => {
                const config = { timestamp: '1234567890.123456', name: 'thumbsup' };
                expect(() => action.validateConfig(config, ['channel', 'timestamp', 'name']))
                    .toThrow('Missing required config field: channel');
            });

            test('should throw error when timestamp is missing', () => {
                const config = { channel: 'C123456', name: 'thumbsup' };
                expect(() => action.validateConfig(config, ['channel', 'timestamp', 'name']))
                    .toThrow('Missing required config field: timestamp');
            });

            test('should throw error when name is missing', () => {
                const config = { channel: 'C123456', timestamp: '1234567890.123456' };
                expect(() => action.validateConfig(config, ['channel', 'timestamp', 'name']))
                    .toThrow('Missing required config field: name');
            });
        });

        describe('execute', () => {
            test('should add reaction successfully', async () => {
                const mockResponse = {
                    ok: true
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    timestamp: '1234567890.123456',
                    name: 'thumbsup'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({ success: true });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://slack.com/api/reactions.add',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            channel: 'C123456',
                            timestamp: '1234567890.123456',
                            name: 'thumbsup'
                        })
                    }
                );
            });

            test('should handle unsuccessful reaction add', async () => {
                const mockResponse = {
                    ok: false,
                    error: 'already_reacted'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    timestamp: '1234567890.123456',
                    name: 'thumbsup'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(false);
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    channel: 'C123456',
                    timestamp: '1234567890.123456',
                    name: 'thumbsup'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Slack OAuth connection required');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection timeout'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    timestamp: '1234567890.123456',
                    name: 'thumbsup'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Connection timeout');
            });

            test('should handle different emoji names', async () => {
                const mockResponse = { ok: true };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    timestamp: '1234567890.123456',
                    name: 'rocket'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.name).toBe('rocket');
            });

            test('should handle message not found error', async () => {
                const mockResponse = {
                    ok: false,
                    error: 'message_not_found'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    channel: 'C123456',
                    timestamp: '9999999999.999999',
                    name: 'thumbsup'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(false);
            });
        });
    });
});
