import { SendMessageAction } from '../../../../src/config/providers/discord/discord/actions/send-message';
import { SendDmAction } from '../../../../src/config/providers/discord/discord/actions/send-dm';
import { AddRoleAction } from '../../../../src/config/providers/discord/discord/actions/add-role';
import { CreateChannelAction } from '../../../../src/config/providers/discord/discord/actions/create-channel';

// Mock global fetch
global.fetch = jest.fn();

describe('Discord Actions', () => {
    beforeEach(() => {
        // Clear all mocks before each test
        jest.clearAllMocks();
    });

    describe('SendMessageAction', () => {
        const action = new SendMessageAction();

        describe('validateConfig', () => {
            test('should pass validation with all required fields', () => {
                const config = {
                    botToken: 'test-token',
                    channelId: '123456789',
                    content: 'Hello, World!'
                };

                expect(() => action.validateConfig(config, ['botToken', 'channelId', 'content'])).not.toThrow();
            });

            test('should throw error when botToken is missing', () => {
                const config = {
                    channelId: '123456789',
                    content: 'Hello'
                };

                expect(() => action.validateConfig(config, ['botToken', 'channelId', 'content']))
                    .toThrow('Missing required config field: botToken');
            });

            test('should throw error when channelId is missing', () => {
                const config = {
                    botToken: 'test-token',
                    content: 'Hello'
                };

                expect(() => action.validateConfig(config, ['botToken', 'channelId', 'content']))
                    .toThrow('Missing required config field: channelId');
            });

            test('should throw error when content is missing', () => {
                const config = {
                    botToken: 'test-token',
                    channelId: '123456789'
                };

                expect(() => action.validateConfig(config, ['botToken', 'channelId', 'content']))
                    .toThrow('Missing required config field: content');
            });

            test('should throw error when field is empty string', () => {
                const config = {
                    botToken: '',
                    channelId: '123456789',
                    content: 'Hello'
                };

                expect(() => action.validateConfig(config, ['botToken', 'channelId', 'content']))
                    .toThrow('Missing required config field: botToken');
            });
        });

        describe('execute', () => {
            test('should send message successfully', async () => {
                const mockResponse = {
                    id: 'message-123',
                    content: 'Hello, World!',
                    channel_id: '123456789'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse,
                    text: async () => JSON.stringify(mockResponse)
                });

                const config = {
                    botToken: 'test-token',
                    channelId: '123456789',
                    content: 'Hello, World!'
                };

                const result = await action.execute(null, config);

                expect(result).toEqual({
                    success: true,
                    messageId: 'message-123'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://discord.com/api/v10/channels/123456789/messages',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bot test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ content: 'Hello, World!' })
                    }
                );
            });

            test('should throw error when Discord API returns error', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401,
                    text: async () => 'Unauthorized'
                });

                const config = {
                    botToken: 'invalid-token',
                    channelId: '123456789',
                    content: 'Hello'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to send message: 401 - Unauthorized');
            });

            test('should throw error when network request fails', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const config = {
                    botToken: 'test-token',
                    channelId: '123456789',
                    content: 'Hello'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Network error');
            });

            test('should throw error when config is invalid', async () => {
                const config = {
                    botToken: 'test-token',
                    channelId: '123456789'
                    // content is missing
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Missing required config field: content');
            });
        });
    });

    describe('SendDmAction', () => {
        const action = new SendDmAction();

        describe('validateConfig', () => {
            test('should pass validation with all required fields', () => {
                const config = {
                    botToken: 'test-token',
                    userId: '987654321',
                    message: 'Hello DM!'
                };

                expect(() => action.validateConfig(config, ['botToken', 'userId', 'message'])).not.toThrow();
            });

            test('should throw error when userId is missing', () => {
                const config = {
                    botToken: 'test-token',
                    message: 'Hello'
                };

                expect(() => action.validateConfig(config, ['botToken', 'userId', 'message']))
                    .toThrow('Missing required config field: userId');
            });

            test('should throw error when message is missing', () => {
                const config = {
                    botToken: 'test-token',
                    userId: '987654321'
                };

                expect(() => action.validateConfig(config, ['botToken', 'userId', 'message']))
                    .toThrow('Missing required config field: message');
            });
        });

        describe('execute', () => {
            test('should send DM successfully', async () => {
                const mockChannelResponse = {
                    id: 'dm-channel-123'
                };

                const mockMessageResponse = {
                    id: 'dm-message-456',
                    content: 'Hello DM!',
                    channel_id: 'dm-channel-123'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => mockChannelResponse,
                        text: async () => JSON.stringify(mockChannelResponse)
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => mockMessageResponse,
                        text: async () => JSON.stringify(mockMessageResponse)
                    });

                const config = {
                    botToken: 'test-token',
                    userId: '987654321',
                    message: 'Hello DM!'
                };

                const result = await action.execute(null, config);

                expect(result).toEqual({
                    success: true,
                    messageId: 'dm-message-456',
                    channelId: 'dm-channel-123'
                });

                // Verify DM channel creation was called
                expect(global.fetch).toHaveBeenNthCalledWith(1,
                    'https://discord.com/api/v10/users/@me/channels',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bot test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ recipient_id: '987654321' })
                    }
                );

                // Verify message sending was called
                expect(global.fetch).toHaveBeenNthCalledWith(2,
                    'https://discord.com/api/v10/channels/dm-channel-123/messages',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bot test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ content: 'Hello DM!' })
                    }
                );
            });

            test('should throw error when DM channel creation fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Forbidden - Cannot send DMs to this user'
                });

                const config = {
                    botToken: 'test-token',
                    userId: '987654321',
                    message: 'Hello'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to create DM channel: 403 - Forbidden - Cannot send DMs to this user');
            });

            test('should throw error when sending DM message fails', async () => {
                const mockChannelResponse = {
                    id: 'dm-channel-123'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => mockChannelResponse,
                        text: async () => JSON.stringify(mockChannelResponse)
                    })
                    .mockResolvedValueOnce({
                        ok: false,
                        status: 400,
                        text: async () => 'Bad Request - Message too long'
                    });

                const config = {
                    botToken: 'test-token',
                    userId: '987654321',
                    message: 'Very long message...'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to send DM: 400 - Bad Request - Message too long');
            });

            test('should throw error when config is invalid', async () => {
                const config = {
                    botToken: 'test-token',
                    userId: '987654321'
                    // message is missing
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Missing required config field: message');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection timeout'));

                const config = {
                    botToken: 'test-token',
                    userId: '987654321',
                    message: 'Hello'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Connection timeout');
            });
        });
    });

    describe('AddRoleAction', () => {
        const action = new AddRoleAction();

        describe('validateConfig', () => {
            test('should pass validation with all required fields', () => {
                const config = {
                    botToken: 'bot-token',
                    guildId: '123456',
                    userId: '789012',
                    roleId: '345678'
                };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'userId', 'roleId'])).not.toThrow();
            });

            test('should throw error when botToken is missing', () => {
                const config = { guildId: '123', userId: '456', roleId: '789' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'userId', 'roleId']))
                    .toThrow('Missing required config field: botToken');
            });

            test('should throw error when guildId is missing', () => {
                const config = { botToken: 'token', userId: '456', roleId: '789' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'userId', 'roleId']))
                    .toThrow('Missing required config field: guildId');
            });

            test('should throw error when userId is missing', () => {
                const config = { botToken: 'token', guildId: '123', roleId: '789' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'userId', 'roleId']))
                    .toThrow('Missing required config field: userId');
            });

            test('should throw error when roleId is missing', () => {
                const config = { botToken: 'token', guildId: '123', userId: '456' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'userId', 'roleId']))
                    .toThrow('Missing required config field: roleId');
            });
        });

        describe('execute', () => {
            test('should add role successfully', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    status: 204
                });

                const config = {
                    botToken: 'test-bot-token',
                    guildId: '123456789',
                    userId: '987654321',
                    roleId: '555666777'
                };

                const result = await action.execute(null, config);

                expect(result).toEqual({ success: true });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://discord.com/api/v10/guilds/123456789/members/987654321/roles/555666777',
                    {
                        method: 'PUT',
                        headers: {
                            'Authorization': 'Bot test-bot-token',
                            'Content-Length': '0'
                        }
                    }
                );
            });

            test('should handle 200 OK response', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    status: 200
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '111',
                    userId: '222',
                    roleId: '333'
                };

                const result = await action.execute(null, config);

                expect(result.success).toBe(true);
            });

            test('should throw error when user not found', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'User not found'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '999999',
                    roleId: '456'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to add role: 404 - User not found');
            });

            test('should throw error when role not found', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Role not found'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '456',
                    roleId: '999999'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to add role: 404 - Role not found');
            });

            test('should throw error when bot lacks permissions', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Missing Permissions'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '456',
                    roleId: '789'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to add role: 403 - Missing Permissions');
            });

            test('should throw error when user is not guild member', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Unknown Member'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '456',
                    roleId: '789'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to add role: 404 - Unknown Member');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection timeout'));

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '456',
                    roleId: '789'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Connection timeout');
            });

            test('should use PUT method', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    status: 204
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '456',
                    roleId: '789'
                };

                await action.execute(null, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].method).toBe('PUT');
            });

            test('should include Content-Length header', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    status: 204
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    userId: '456',
                    roleId: '789'
                };

                await action.execute(null, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].headers['Content-Length']).toBe('0');
            });
        });
    });

    describe('CreateChannelAction', () => {
        const action = new CreateChannelAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = {
                    botToken: 'bot-token',
                    guildId: '123456',
                    name: 'new-channel'
                };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'name'])).not.toThrow();
            });

            test('should throw error when botToken is missing', () => {
                const config = { guildId: '123', name: 'channel' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'name']))
                    .toThrow('Missing required config field: botToken');
            });

            test('should throw error when guildId is missing', () => {
                const config = { botToken: 'token', name: 'channel' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'name']))
                    .toThrow('Missing required config field: guildId');
            });

            test('should throw error when name is missing', () => {
                const config = { botToken: 'token', guildId: '123' };
                expect(() => action.validateConfig(config, ['botToken', 'guildId', 'name']))
                    .toThrow('Missing required config field: name');
            });
        });

        describe('execute', () => {
            test('should create text channel successfully', async () => {
                const mockResponse = {
                    id: 'channel-123456',
                    name: 'new-channel',
                    type: 0
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const config = {
                    botToken: 'test-bot-token',
                    guildId: '987654321',
                    name: 'new-channel'
                };

                const result = await action.execute(null, config);

                expect(result).toEqual({
                    success: true,
                    channelId: 'channel-123456',
                    channelName: 'new-channel'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://discord.com/api/v10/guilds/987654321/channels',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bot test-bot-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ name: 'new-channel', type: 0 })
                    }
                );
            });

            test('should create voice channel with type parameter', async () => {
                const mockResponse = {
                    id: 'voice-channel-789',
                    name: 'Voice Room',
                    type: 2
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'Voice Room',
                    type: 2
                };

                const result = await action.execute(null, config);

                expect(result.success).toBe(true);
                expect(result.channelId).toBe('voice-channel-789');

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);
                expect(body.type).toBe(2);
            });

            test('should default to type 0 when type not specified', async () => {
                const mockResponse = {
                    id: 'channel-default',
                    name: 'default-channel',
                    type: 0
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'default-channel'
                };

                await action.execute(null, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);
                expect(body.type).toBe(0);
            });

            test('should throw error when guild not found', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Guild not found'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '999999',
                    name: 'channel'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to create channel: 404 - Guild not found');
            });

            test('should throw error when bot lacks permissions', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Missing Permissions'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'channel'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to create channel: 403 - Missing Permissions');
            });

            test('should throw error when channel name is invalid', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 400,
                    text: async () => 'Invalid channel name'
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'invalid name!!!'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Failed to create channel: 400 - Invalid channel name');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network failure'));

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'channel'
                };

                await expect(action.execute(null, config))
                    .rejects.toThrow('Network failure');
            });

            test('should create category channel with type 4', async () => {
                const mockResponse = {
                    id: 'category-123',
                    name: 'Category',
                    type: 4
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'Category',
                    type: 4
                };

                const result = await action.execute(null, config);

                expect(result.success).toBe(true);
                expect(result.channelName).toBe('Category');
            });

            test('should handle channel names with hyphens and underscores', async () => {
                const mockResponse = {
                    id: 'channel-special',
                    name: 'my-special_channel',
                    type: 0
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const config = {
                    botToken: 'test-token',
                    guildId: '123',
                    name: 'my-special_channel'
                };

                const result = await action.execute(null, config);

                expect(result.channelName).toBe('my-special_channel');
            });
        });
    });
});
