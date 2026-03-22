import { NewSavedTrackTrigger } from '../../../../src/config/providers/spotify/spotify/triggers/new-saved-track';
import { NewPlaylistCreatedTrigger } from '../../../../src/config/providers/spotify/spotify/triggers/new-playlist-created';

// Mock global fetch
global.fetch = jest.fn();

describe('Spotify Triggers', () => {
    beforeEach(() => {
        // Clear all mocks before each test
        jest.clearAllMocks();
    });

    describe('NewSavedTrackTrigger', () => {
        describe('Connection Validation', () => {
            test('should throw error when accessToken is missing', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = null;
                const configuration = {};

                await expect(trigger.execute(connection, configuration))
                    .rejects.toThrow('Spotify OAuth connection required');
            });

            test('should throw error when connection object exists but accessToken is undefined', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { userId: 123, accessToken: undefined };
                const configuration = {};

                await expect(trigger.execute(connection, configuration))
                    .rejects.toThrow('Spotify OAuth connection required');
            });
        });

        describe('API Interaction', () => {
            test('should fetch saved tracks from Spotify API with correct headers', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-access-token' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({
                        items: []
                    })
                });

                await trigger.execute(connection, {});

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.spotify.com/v1/me/tracks?limit=1',
                    {
                        headers: {
                            'Authorization': 'Bearer test-access-token'
                        }
                    }
                );
            });

            test('should throw error when Spotify API returns error', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'invalid-token' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401,
                    text: async () => 'Unauthorized'
                });

                await expect(trigger.execute(connection, {}))
                    .rejects.toThrow('Failed to fetch saved tracks: 401 - Unauthorized');
            });

            test('should handle network errors', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                await expect(trigger.execute(connection, {}))
                    .rejects.toThrow('Network error');
            });
        });

        describe('Trigger Logic', () => {
            test('should not trigger when no tracks are saved', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({
                        items: []
                    })
                });

                const result = await trigger.execute(connection, {});

                expect(result).toEqual({
                    triggered: false
                });
            });

            test('should not trigger on first check (initializing lastCheckedId)', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const mockTrack = {
                    id: 'track-123',
                    name: 'The Summoning',
                    artists: [{ name: 'Sleep Token' }],
                    album: { name: 'Take Me Back to Eden' },
                    external_urls: { spotify: 'https://open.spotify.com/track/123' }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({
                        items: [{ track: mockTrack }]
                    })
                });

                const result = await trigger.execute(connection, {});

                // First check should not trigger (initializes lastCheckedId)
                expect(result).toEqual({
                    triggered: false
                });
            });

            test('should not trigger when same track is still the latest', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const mockTrack = {
                    id: 'track-123',
                    name: 'The Summoning',
                    artists: [{ name: 'Sleep Token' }],
                    album: { name: 'Take Me Back to Eden' },
                    external_urls: { spotify: 'https://open.spotify.com/track/123' }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: mockTrack }] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: mockTrack }] })
                    });

                // First check - initialize
                await trigger.execute(connection, {});

                // Second check - same track
                const result = await trigger.execute(connection, {});

                expect(result).toEqual({
                    triggered: false
                });
            });

            test('should trigger when a new track is saved', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const firstTrack = {
                    id: 'track-123',
                    name: 'The Summoning',
                    artists: [{ name: 'Sleep Token' }],
                    album: { name: 'Take Me Back to Eden' },
                    external_urls: { spotify: 'https://open.spotify.com/track/123' }
                };

                const newTrack = {
                    id: 'track-456',
                    name: 'Chokehold',
                    artists: [{ name: 'Sleep Token' }],
                    album: { name: 'Take Me Back to Eden' },
                    external_urls: { spotify: 'https://open.spotify.com/track/456' }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: firstTrack }] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: newTrack }] })
                    });

                // First check - initialize with track-123
                await trigger.execute(connection, {});

                // Second check - new track-456 detected
                const result = await trigger.execute(connection, {});

                expect(result).toEqual({
                    triggered: true,
                    data: {
                        trackId: 'track-456',
                        trackName: 'Chokehold',
                        artistName: 'Sleep Token',
                        albumName: 'Take Me Back to Eden',
                        trackUrl: 'https://open.spotify.com/track/456'
                    }
                });
            });

            test('should extract correct track data fields', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const track1 = {
                    id: 'old-track',
                    name: 'Old Song',
                    artists: [{ name: 'Old Artist' }],
                    album: { name: 'Old Album' },
                    external_urls: { spotify: 'https://old.url' }
                };

                const track2 = {
                    id: 'new-track',
                    name: 'New Song',
                    artists: [{ name: 'New Artist' }, { name: 'Featured Artist' }],
                    album: { name: 'New Album' },
                    external_urls: { spotify: 'https://new.url' }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: track1 }] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: track2 }] })
                    });

                await trigger.execute(connection, {});
                const result = await trigger.execute(connection, {});

                expect(result.data).toEqual({
                    trackId: 'new-track',
                    trackName: 'New Song',
                    artistName: 'New Artist', // First artist only
                    albumName: 'New Album',
                    trackUrl: 'https://new.url'
                });
            });

            test('should use default artist name when artists array is empty', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const track1 = {
                    id: 'track-1',
                    name: 'Track 1',
                    artists: [{ name: 'Artist 1' }],
                    album: { name: 'Album 1' },
                    external_urls: { spotify: 'https://url1' }
                };

                const track2 = {
                    id: 'track-2',
                    name: 'Track 2',
                    artists: [], // Empty artists array
                    album: { name: 'Album 2' },
                    external_urls: { spotify: 'https://url2' }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: track1 }] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [{ track: track2 }] })
                    });

                await trigger.execute(connection, {});
                const result = await trigger.execute(connection, {});

                expect(result.data?.artistName).toBe('Sleep Token'); // Default value
            });
        });

        describe('State Management', () => {
            test('should maintain state across multiple checks', async () => {
                const trigger = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const tracks = [
                    { id: 'track-1', name: 'Track 1', artists: [{ name: 'Artist' }], album: { name: 'Album' }, external_urls: { spotify: 'url1' } },
                    { id: 'track-2', name: 'Track 2', artists: [{ name: 'Artist' }], album: { name: 'Album' }, external_urls: { spotify: 'url2' } },
                    { id: 'track-3', name: 'Track 3', artists: [{ name: 'Artist' }], album: { name: 'Album' }, external_urls: { spotify: 'url3' } }
                ];

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [{ track: tracks[0] }] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [{ track: tracks[1] }] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [{ track: tracks[2] }] }) });

                // Initialize
                const result1 = await trigger.execute(connection, {});
                expect(result1.triggered).toBe(false);

                // Trigger on new track
                const result2 = await trigger.execute(connection, {});
                expect(result2.triggered).toBe(true);
                expect(result2.data?.trackId).toBe('track-2');

                // Trigger on another new track
                const result3 = await trigger.execute(connection, {});
                expect(result3.triggered).toBe(true);
                expect(result3.data?.trackId).toBe('track-3');
            });

            test('should handle independent state for different trigger instances', async () => {
                const trigger1 = new NewSavedTrackTrigger();
                const trigger2 = new NewSavedTrackTrigger();
                const connection = { accessToken: 'test-token' };

                const track = {
                    id: 'track-123',
                    name: 'Track',
                    artists: [{ name: 'Artist' }],
                    album: { name: 'Album' },
                    external_urls: { spotify: 'url' }
                };

                (global.fetch as jest.Mock).mockResolvedValue({
                    ok: true,
                    json: async () => ({ items: [{ track }] })
                });

                // Both should initialize independently
                await trigger1.execute(connection, {});
                await trigger2.execute(connection, {});

                // Both should not trigger (same track)
                const result1 = await trigger1.execute(connection, {});
                const result2 = await trigger2.execute(connection, {});

                expect(result1.triggered).toBe(false);
                expect(result2.triggered).toBe(false);
            });
        });
    });

    describe('NewPlaylistCreatedTrigger', () => {
        describe('Connection Validation', () => {
            test('should throw error when accessToken is missing', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = null;
                const configuration = {};

                await expect(trigger.execute(connection, configuration))
                    .rejects.toThrow('Spotify OAuth connection required');
            });

            test('should throw error when connection object exists but accessToken is undefined', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { userId: 123, accessToken: undefined };
                const configuration = {};

                await expect(trigger.execute(connection, configuration))
                    .rejects.toThrow('Spotify OAuth connection required');
            });
        });

        describe('API Interaction', () => {
            test('should fetch playlists from Spotify API with correct headers', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-access-token' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ items: [] })
                });

                await trigger.execute(connection, {});

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.spotify.com/v1/me/playlists?limit=1',
                    {
                        headers: {
                            'Authorization': 'Bearer test-access-token'
                        }
                    }
                );
            });

            test('should throw error when Spotify API returns error', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'invalid-token' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401,
                    text: async () => 'Unauthorized'
                });

                await expect(trigger.execute(connection, {}))
                    .rejects.toThrow('Failed to fetch playlists: 401 - Unauthorized');
            });

            test('should handle network errors', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                await expect(trigger.execute(connection, {}))
                    .rejects.toThrow('Network error');
            });
        });

        describe('Trigger Logic', () => {
            test('should not trigger when no playlists exist', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ items: [] })
                });

                const result = await trigger.execute(connection, {});

                expect(result).toEqual({ triggered: false });
            });

            test('should not trigger on first check (initializing lastCheckedId)', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                const mockPlaylist = {
                    id: 'playlist-123',
                    name: 'My Playlist',
                    external_urls: { spotify: 'https://open.spotify.com/playlist/123' },
                    tracks: { total: 50 }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ items: [mockPlaylist] })
                });

                const result = await trigger.execute(connection, {});

                expect(result).toEqual({ triggered: false });
            });

            test('should not trigger when same playlist is still the latest', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                const mockPlaylist = {
                    id: 'playlist-123',
                    name: 'My Playlist',
                    external_urls: { spotify: 'https://open.spotify.com/playlist/123' },
                    tracks: { total: 50 }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [mockPlaylist] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [mockPlaylist] })
                    });

                // First check - initialize
                await trigger.execute(connection, {});

                // Second check - same playlist
                const result = await trigger.execute(connection, {});

                expect(result).toEqual({ triggered: false });
            });

            test('should trigger when a new playlist is created', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                const firstPlaylist = {
                    id: 'playlist-123',
                    name: 'Old Playlist',
                    external_urls: { spotify: 'https://open.spotify.com/playlist/123' },
                    tracks: { total: 25 }
                };

                const newPlaylist = {
                    id: 'playlist-456',
                    name: 'New Playlist',
                    external_urls: { spotify: 'https://open.spotify.com/playlist/456' },
                    tracks: { total: 10 }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [firstPlaylist] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [newPlaylist] })
                    });

                // First check - initialize with playlist-123
                await trigger.execute(connection, {});

                // Second check - new playlist-456 detected
                const result = await trigger.execute(connection, {});

                expect(result).toEqual({
                    triggered: true,
                    data: {
                        playlistId: 'playlist-456',
                        playlistName: 'New Playlist',
                        playlistUrl: 'https://open.spotify.com/playlist/456',
                        trackCount: 10
                    }
                });
            });

            test('should extract correct playlist data fields', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                const playlist1 = {
                    id: 'old-playlist',
                    name: 'Old',
                    external_urls: { spotify: 'https://old.url' },
                    tracks: { total: 100 }
                };

                const playlist2 = {
                    id: 'new-playlist',
                    name: 'Workout Mix',
                    external_urls: { spotify: 'https://new.url' },
                    tracks: { total: 42 }
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [playlist1] })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ items: [playlist2] })
                    });

                await trigger.execute(connection, {});
                const result = await trigger.execute(connection, {});

                expect(result.data).toEqual({
                    playlistId: 'new-playlist',
                    playlistName: 'Workout Mix',
                    playlistUrl: 'https://new.url',
                    trackCount: 42
                });
            });
        });

        describe('State Management', () => {
            test('should maintain state across multiple checks', async () => {
                const trigger = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                const playlists = [
                    { id: 'p1', name: 'Playlist 1', external_urls: { spotify: 'url1' }, tracks: { total: 10 } },
                    { id: 'p2', name: 'Playlist 2', external_urls: { spotify: 'url2' }, tracks: { total: 20 } },
                    { id: 'p3', name: 'Playlist 3', external_urls: { spotify: 'url3' }, tracks: { total: 30 } }
                ];

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [playlists[0]] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [playlists[1]] }) })
                    .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [playlists[2]] }) });

                // Initialize
                const result1 = await trigger.execute(connection, {});
                expect(result1.triggered).toBe(false);

                // Trigger on new playlist
                const result2 = await trigger.execute(connection, {});
                expect(result2.triggered).toBe(true);
                expect(result2.data?.playlistId).toBe('p2');

                // Trigger on another new playlist
                const result3 = await trigger.execute(connection, {});
                expect(result3.triggered).toBe(true);
                expect(result3.data?.playlistId).toBe('p3');
            });

            test('should handle independent state for different trigger instances', async () => {
                const trigger1 = new NewPlaylistCreatedTrigger();
                const trigger2 = new NewPlaylistCreatedTrigger();
                const connection = { accessToken: 'test-token' };

                const playlist = {
                    id: 'playlist-123',
                    name: 'Playlist',
                    external_urls: { spotify: 'url' },
                    tracks: { total: 50 }
                };

                (global.fetch as jest.Mock).mockResolvedValue({
                    ok: true,
                    json: async () => ({ items: [playlist] })
                });

                // Both should initialize independently
                await trigger1.execute(connection, {});
                await trigger2.execute(connection, {});

                // Both should not trigger (same playlist)
                const result1 = await trigger1.execute(connection, {});
                const result2 = await trigger2.execute(connection, {});

                expect(result1.triggered).toBe(false);
                expect(result2.triggered).toBe(false);
            });
        });
    });
});
