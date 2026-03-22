import { CreateChannelAction } from '../../../../src/config/providers/slack/slack/actions/create-channel';

// Mock global fetch
global.fetch = jest.fn();

describe('Slack - Create Channel Action', () => {
    let action: CreateChannelAction;

    beforeEach(() => {
        action = new CreateChannelAction();
        jest.clearAllMocks();
    });

    describe('execute', () => {
        const mockConnection = {
            accessToken: 'xoxb-test-token',
            provider: 'slack'
        };

        test('should create public channel successfully', async () => {
            const mockConfig = {
                name: 'new-channel',
                isPrivate: false
            };

            const mockResponse = {
                ok: true,
                channel: {
                    id: 'C123456',
                    name: 'new-channel',
                    is_channel: true,
                    is_private: false,
                    created: 1609459200
                }
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await action.execute(mockConnection, mockConfig);

            expect(global.fetch).toHaveBeenCalledWith(
                'https://slack.com/api/conversations.create',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Authorization': 'Bearer xoxb-test-token',
                        'Content-Type': 'application/json'
                    })
                })
            );

            expect(result).toMatchObject({
                success: true,
                channelId: 'C123456',
                channelName: 'new-channel'
            });
        });

        test('should create private channel successfully', async () => {
            const mockConfig = {
                name: 'private-channel',
                isPrivate: true
            };

            const mockResponse = {
                ok: true,
                channel: {
                    id: 'C789012',
                    name: 'private-channel',
                    is_channel: false,
                    is_group: true,
                    is_private: true,
                    created: 1609459200
                }
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await action.execute(mockConnection, mockConfig);

            expect(result).toMatchObject({
                success: true,
                channelId: 'C789012',
                isPrivate: true
            });
        });

        test('should handle name_taken error', async () => {
            const mockConfig = {
                name: 'existing-channel',
                isPrivate: false
            };

            const mockResponse = {
                ok: false,
                error: 'name_taken'
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await action.execute(mockConnection, mockConfig);

            expect(result).toMatchObject({
                success: false,
                error: expect.stringContaining('name_taken')
            });
        });

        test('should handle invalid_name error', async () => {
            const mockConfig = {
                name: 'INVALID NAME!',
                isPrivate: false
            };

            const mockResponse = {
                ok: false,
                error: 'invalid_name'
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await action.execute(mockConnection, mockConfig);

            expect(result).toMatchObject({
                success: false,
                error: expect.stringContaining('invalid')
            });
        });

        test('should handle missing channel name', async () => {
            const mockConfig = {
                isPrivate: false
                // name is missing
            };

            const result = await action.execute(mockConnection, mockConfig as any);

            expect(result).toMatchObject({
                success: false,
                error: expect.stringContaining('required')
            });
        });

        test('should handle HTTP error', async () => {
            const mockConfig = {
                name: 'test-channel',
                isPrivate: false
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 401,
                statusText: 'Unauthorized'
            });

            const result = await action.execute(mockConnection, mockConfig);

            expect(result).toMatchObject({
                success: false,
                error: expect.any(String)
            });
        });

        test('should handle network error', async () => {
            const mockConfig = {
                name: 'test-channel',
                isPrivate: false
            };

            (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

            const result = await action.execute(mockConnection, mockConfig);

            expect(result).toMatchObject({
                success: false,
                error: expect.any(String)
            });
        });
    });
});
