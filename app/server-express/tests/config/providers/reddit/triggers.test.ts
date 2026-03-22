import { NewPostInSubredditTrigger } from '../../../../src/config/providers/reddit/reddit/triggers/new-post-in-subreddit';

// Mock global fetch
global.fetch = jest.fn();

describe('Reddit Triggers', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('NewPostInSubredditTrigger', () => {
        const trigger = new NewPostInSubredditTrigger();

        describe('execute', () => {
            test('should not trigger on first execution (initialization)', async () => {
                const mockResponse = {
                    data: {
                        children: [
                            {
                                data: {
                                    id: 'post123',
                                    title: 'First Post',
                                    author: 'user1',
                                    permalink: '/r/programming/comments/post123/first_post/',
                                    selftext: 'This is the content'
                                }
                            }
                        ]
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'programming' };

                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(false);
                expect(global.fetch).toHaveBeenCalledWith(
                    'https://oauth.reddit.com/r/programming/new?limit=1',
                    {
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'User-Agent': 'AREA-PROJECT-TEK3/2.0.1 (by team 15)'
                        }
                    }
                );
            });

            test('should trigger when a new post is detected', async () => {
                const firstPost = {
                    id: 'post123',
                    title: 'First Post',
                    author: 'user1',
                    permalink: '/r/programming/comments/post123/first_post/',
                    selftext: 'First content'
                };

                const newPost = {
                    id: 'post456',
                    title: 'New Post',
                    author: 'user2',
                    permalink: '/r/programming/comments/post456/new_post/',
                    selftext: 'New content'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: firstPost }] } })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: newPost }] } })
                    });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'programming' };

                // First execution - initialization
                await trigger.execute(connection, config);

                // Second execution - should trigger
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(true);
                expect(result.data).toEqual({
                    postId: 'post456',
                    title: 'New Post',
                    author: 'user2',
                    url: 'https://reddit.com/r/programming/comments/post456/new_post/',
                    selftext: 'New content'
                });
            });

            test('should not trigger when same post is still latest', async () => {
                const samePost = {
                    id: 'post123',
                    title: 'Same Post',
                    author: 'user1',
                    permalink: '/r/test/comments/post123/same/',
                    selftext: 'Content'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: samePost }] } })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: samePost }] } })
                    });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'test' };

                await trigger.execute(connection, config);
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(false);
            });

            test('should handle posts without selftext', async () => {
                const linkPost = {
                    id: 'post789',
                    title: 'Link Post',
                    author: 'user3',
                    permalink: '/r/news/comments/post789/link/',
                    selftext: '',
                    url: 'https://example.com'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: { ...linkPost, id: 'init' } }] } })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: linkPost }] } })
                    });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'news' };

                await trigger.execute(connection, config);
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(true);
                expect(result.data?.selftext).toBe('');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { subreddit: 'test' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Reddit OAuth connection required');
            });

            test('should throw error when subreddit is missing', async () => {
                const connection = { accessToken: 'test-token' };
                const config = {};

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Subreddit parameter is required');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Forbidden'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = { subreddit: 'private' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Failed to fetch posts: 403 - Forbidden');
            });

            test('should handle empty subreddit response', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ data: { children: [] } })
                });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'emptysubreddit' };

                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(false);
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'test' };

                await expect(trigger.execute(connection, config))
                    .rejects.toThrow('Network error');
            });

            test('should track different subreddits independently', async () => {
                const post1 = {
                    id: 'post1',
                    title: 'Post in sub1',
                    author: 'user1',
                    permalink: '/r/sub1/comments/post1/',
                    selftext: 'Content 1'
                };

                const post2 = {
                    id: 'post2',
                    title: 'Post in sub2',
                    author: 'user2',
                    permalink: '/r/sub2/comments/post2/',
                    selftext: 'Content 2'
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: post1 }] } })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: post2 }] } })
                    });

                const connection = { accessToken: 'test-token' };

                // Initialize both subreddits
                await trigger.execute(connection, { subreddit: 'sub1' });
                await trigger.execute(connection, { subreddit: 'sub2' });

                // Both should be stored independently
                expect(global.fetch).toHaveBeenCalledTimes(2);
            });

            test('should include User-Agent header in requests', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ data: { children: [] } })
                });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'test' };

                await trigger.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].headers['User-Agent']).toBe('AREA-PROJECT-TEK3/2.0.1 (by team 15)');
            });

            test('should handle special characters in subreddit name', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => ({ data: { children: [] } })
                });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'test_sub' };

                await trigger.execute(connection, config);

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://oauth.reddit.com/r/test_sub/new?limit=1',
                    expect.any(Object)
                );
            });

            test('should handle posts with long selftext', async () => {
                const longContent = 'A'.repeat(10000);
                const post = {
                    id: 'post123',
                    title: 'Long Post',
                    author: 'user1',
                    permalink: '/r/test/comments/post123/',
                    selftext: longContent
                };

                (global.fetch as jest.Mock)
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: { ...post, id: 'init' } }] } })
                    })
                    .mockResolvedValueOnce({
                        ok: true,
                        json: async () => ({ data: { children: [{ data: post }] } })
                    });

                const connection = { accessToken: 'test-token' };
                const config = { subreddit: 'test' };

                await trigger.execute(connection, config);
                const result = await trigger.execute(connection, config);

                expect(result.triggered).toBe(true);
                expect(result.data?.selftext).toBe(longContent);
            });
        });
    });
});
