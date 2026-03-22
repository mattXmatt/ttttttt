import { NewFollowerTrigger } from '../../../../src/config/providers/twitch/twitch/triggers/new-follower';

// Mock fetch globally
global.fetch = jest.fn();

describe('Twitch - New Follower Trigger', () => {
    let trigger: NewFollowerTrigger;
    const mockAccessToken = 'mock_twitch_token';
    const mockClientId = 'mock_client_id';

    beforeEach(() => {
        trigger = new NewFollowerTrigger();
        process.env.TWITCH_CLIENT_ID = mockClientId;
        jest.clearAllMocks();
    });

    afterEach(() => {
        delete process.env.TWITCH_CLIENT_ID;
    });

    describe('Authentication and Configuration', () => {
        test('should throw error when access token is missing', async () => {
            const connection = { accessToken: null };
            const configuration = {};

            await expect(trigger.execute(connection, configuration)).rejects.toThrow('Twitch OAuth connection required');
        });

        test('should throw error when client ID is not configured', async () => {
            delete process.env.TWITCH_CLIENT_ID;
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            await expect(trigger.execute(connection, configuration)).rejects.toThrow('Twitch client ID not configured');
        });
    });

    describe('Follower Detection', () => {
        test('should detect new follower on first check after initialization', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            const mockUserData = {
                data: [{ id: 'broadcaster_123' }]
            };

            const mockFollowerData = {
                data: [
                    {
                        user_id: 'follower_123',
                        user_name: 'NewFollower',
                        followed_at: '2025-11-02T10:00:00Z'
                    }
                ]
            };

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockFollowerData
                });

            // First check - should not trigger (initialization)
            const result1 = await trigger.execute(connection, configuration);
            expect(result1.triggered).toBe(false);

            // Reset mocks for second call
            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => {
                        return {
                            data: [
                                {
                                    user_id: 'follower_456',
                                    user_name: 'AnotherFollower',
                                    followed_at: '2025-11-02T11:00:00Z'
                                }
                            ]
                        };
                    }
                });

            // Second check with new follower - should trigger
            const result2 = await trigger.execute(connection, configuration);
            expect(result2.triggered).toBe(true);
            expect(result2.data).toEqual({
                followerId: 'follower_456',
                followerName: 'AnotherFollower',
                followedAt: '2025-11-02T11:00:00Z'
            });
        });

        test('should not trigger when follower has not changed', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            const mockUserData = {
                data: [{ id: 'broadcaster_123' }]
            };

            const mockFollowerData = {
                data: [
                    {
                        user_id: 'follower_123',
                        user_name: 'SameFollower',
                        followed_at: '2025-11-02T10:00:00Z'
                    }
                ]
            };

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockFollowerData
                });

            // First check
            await trigger.execute(connection, configuration);

            // Reset mocks for second call with same follower
            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockFollowerData
                });

            // Second check - should not trigger (same follower)
            const result = await trigger.execute(connection, configuration);
            expect(result.triggered).toBe(false);
        });

        test('should return false when no followers exist', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            const mockUserData = {
                data: [{ id: 'broadcaster_123' }]
            };

            const mockEmptyFollowerData = {
                data: []
            };

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockEmptyFollowerData
                });

            const result = await trigger.execute(connection, configuration);
            expect(result.triggered).toBe(false);
        });
    });

    describe('API Requests', () => {
        test('should make correct API calls with proper headers', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            const mockUserData = {
                data: [{ id: 'broadcaster_123' }]
            };

            const mockFollowerData = {
                data: [
                    {
                        user_id: 'follower_123',
                        user_name: 'TestFollower',
                        followed_at: '2025-11-02T10:00:00Z'
                    }
                ]
            };

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockFollowerData
                });

            await trigger.execute(connection, configuration);

            expect(global.fetch).toHaveBeenCalledTimes(2);

            // Verify user API call
            expect(global.fetch).toHaveBeenNthCalledWith(
                1,
                'https://api.twitch.tv/helix/users',
                expect.objectContaining({
                    headers: {
                        'Authorization': `Bearer ${mockAccessToken}`,
                        'Client-Id': mockClientId
                    }
                })
            );

            // Verify followers API call
            expect(global.fetch).toHaveBeenNthCalledWith(
                2,
                'https://api.twitch.tv/helix/channels/followers?broadcaster_id=broadcaster_123&first=1',
                expect.objectContaining({
                    headers: {
                        'Authorization': `Bearer ${mockAccessToken}`,
                        'Client-Id': mockClientId
                    }
                })
            );
        });
    });

    describe('Error Handling', () => {
        test('should return false when user API call fails', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 401
            });

            const result = await trigger.execute(connection, configuration);
            expect(result.triggered).toBe(false);
        });

        test('should return false when broadcaster ID is not found', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            const mockUserData = {
                data: []
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => mockUserData
            });

            const result = await trigger.execute(connection, configuration);
            expect(result.triggered).toBe(false);
        });

        test('should throw error when followers API call fails', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            const mockUserData = {
                data: [{ id: 'broadcaster_123' }]
            };

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockUserData
                })
                .mockResolvedValueOnce({
                    ok: false,
                    status: 500,
                    text: async () => 'Internal Server Error'
                });

            await expect(trigger.execute(connection, configuration)).rejects.toThrow('Failed to fetch followers');
        });

        test('should handle network errors', async () => {
            const connection = { accessToken: mockAccessToken };
            const configuration = {};

            (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

            await expect(trigger.execute(connection, configuration)).rejects.toThrow('Network error');
        });
    });
});
