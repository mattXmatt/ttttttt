import { StreamGoesLiveTrigger } from '../../../../src/config/providers/twitch/twitch/triggers/stream-goes-live';

// Mock global fetch and environment
global.fetch = jest.fn();
const originalEnv = process.env;

describe('Twitch Triggers', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env = { ...originalEnv, TWITCH_CLIENT_ID: 'test-client-id' };
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    describe('StreamGoesLiveTrigger', () => {
        const trigger = new StreamGoesLiveTrigger();

        describe('execute', () => {
            test('should not trigger when stream is offline', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ data: [] })
                });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(false);
                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.twitch.tv/helix/streams?user_id=user123',
                    {
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Client-Id': 'test-client-id'
                        }
                    }
                );
            });

            test('should trigger when stream goes live (offline to online)', async () => {
                const streamData = {
                    id: 'stream123',
                    user_name: 'streamer1',
                    title: 'Epic Gaming Stream',
                    game_name: 'Minecraft',
                    viewer_count: 1000,
                    started_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [] }) // Offline
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [streamData] }) // Online
                    });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                // First check - offline
                const result1 = await trigger.execute(connection, config);
                expect(result1.triggered).toBe(false);

                // Second check - online (should trigger)
                const result2 = await trigger.execute(connection, config);
                expect(result2.triggered).toBe(true);
                expect(result2.data).toEqual({
                    streamId: 'stream123',
                    userName: 'streamer1',
                    title: 'Epic Gaming Stream',
                    gameName: 'Minecraft',
                    viewerCount: 1000,
                    startedAt: '2025-11-01T12:00:00Z'
                });
            });

            test('should not trigger when stream is already live', async () => {
                const streamData = {
                    id: 'stream123',
                    user_name: 'streamer1',
                    title: 'Stream',
                    game_name: 'Game',
                    viewer_count: 500,
                    started_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [streamData] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [streamData] })
                    });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                // First check - live (no trigger, initialization)
                const result1 = await trigger.execute(connection, config);
                expect(result1.triggered).toBe(false);

                // Second check - still live (no trigger)
                const result2 = await trigger.execute(connection, config);
                expect(result2.triggered).toBe(false);
            });

            test('should not trigger when stream goes offline', async () => {
                const streamData = {
                    id: 'stream123',
                    user_name: 'streamer1',
                    title: 'Stream',
                    game_name: 'Game',
                    viewer_count: 500,
                    started_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [streamData] }) // Online
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [] }) // Offline
                    });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await trigger.execute(connection, config);
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(false);
            });

            test('should trigger again when stream goes live after being offline', async () => {
                const streamData1 = {
                    id: 'stream123',
                    user_name: 'streamer1',
                    title: 'First Stream',
                    game_name: 'Game1',
                    viewer_count: 500,
                    started_at: '2025-11-01T12:00:00Z'
                };

                const streamData2 = {
                    id: 'stream456',
                    user_name: 'streamer1',
                    title: 'Second Stream',
                    game_name: 'Game2',
                    viewer_count: 600,
                    started_at: '2025-11-01T14:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [] }) // Offline
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [streamData1] }) // Online
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [] }) // Offline again
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: [streamData2] }) // Online again
                    });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await trigger.execute(connection, config); // Offline
                const result1 = await trigger.execute(connection, config); // First online
                expect(result1.triggered).toBe(true);
                expect(result1.data?.title).toBe('First Stream');

                await trigger.execute(connection, config); // Offline
                const result2 = await trigger.execute(connection, config); // Second online
                expect(result2.triggered).toBe(true);
                expect(result2.data?.title).toBe('Second Stream');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { userId: 'user123' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Twitch OAuth connection required');
            });

            test('should throw error when client ID is not configured', async () => {
                process.env.TWITCH_CLIENT_ID = '';

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Twitch client ID not configured');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401,
                    text: async () => 'Unauthorized'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = { userId: 'user123' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Failed to fetch stream: 401 - Unauthorized');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Network error');
            });

            test('should track different users independently', async () => {
                const stream1 = {
                    id: 'stream1',
                    user_name: 'user1',
                    title: 'Stream 1',
                    game_name: 'Game1',
                    viewer_count: 100,
                    started_at: '2025-11-01T12:00:00Z'
                };

                const stream2 = {
                    id: 'stream2',
                    user_name: 'user2',
                    title: 'Stream 2',
                    game_name: 'Game2',
                    viewer_count: 200,
                    started_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [stream1] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [stream2] }) });

                const connection = { accessToken: 'test-token' };

                // User 1: offline then online
                await trigger.execute(connection, { userId: 'user1' });
                const result1 = await trigger.execute(connection, { userId: 'user1' });
                expect(result1.triggered).toBe(true);
                expect(result1.data?.userName).toBe('user1');

                // User 2: offline then online
                await trigger.execute(connection, { userId: 'user2' });
                const result2 = await trigger.execute(connection, { userId: 'user2' });
                expect(result2.triggered).toBe(true);
                expect(result2.data?.userName).toBe('user2');
            });

            test('should include correct headers in API request', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ data: [] })
                });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await trigger.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].headers['Authorization']).toBe('Bearer test-token');
                expect(callArgs[1].headers['Client-Id']).toBe('test-client-id');
            });

            test('should handle stream with zero viewers', async () => {
                const streamData = {
                    id: 'stream123',
                    user_name: 'streamer1',
                    title: 'Starting Stream',
                    game_name: 'Just Chatting',
                    viewer_count: 0,
                    started_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [streamData] }) });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await trigger.execute(connection, config);
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(true);
                expect(result.data?.viewerCount).toBe(0);
            });

            test('should handle stream with special characters in title', async () => {
                const streamData = {
                    id: 'stream123',
                    user_name: 'streamer1',
                    title: 'Epic Stream! 🎮 [18+] #gaming',
                    game_name: 'Fortnite',
                    viewer_count: 500,
                    started_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [streamData] }) });

                const connection = { accessToken: 'test-token' };
                const config = { userId: 'user123' };

                await trigger.execute(connection, config);
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(true);
                expect(result.data?.title).toBe('Epic Stream! 🎮 [18+] #gaming');
            });
        });
    });
});
