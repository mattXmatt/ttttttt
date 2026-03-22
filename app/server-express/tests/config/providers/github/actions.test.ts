import { CreateIssueAction } from '../../../../src/config/providers/github/github/actions/create-issue';
import { CreateCommentAction } from '../../../../src/config/providers/github/github/actions/create-comment';

// Mock global fetch
global.fetch = jest.fn();

describe('GitHub Actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('CreateIssueAction', () => {
        const action = new CreateIssueAction();

        describe('validateConfig', () => {
            test('should pass validation with all required fields', () => {
                const config = {
                    owner: 'user',
                    repo: 'repository',
                    title: 'Bug report'
                };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'title'])).not.toThrow();
            });

            test('should throw error when owner is missing', () => {
                const config = { repo: 'repo', title: 'Bug' };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'title']))
                    .toThrow('Missing required config field: owner');
            });

            test('should throw error when repo is missing', () => {
                const config = { owner: 'user', title: 'Bug' };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'title']))
                    .toThrow('Missing required config field: repo');
            });

            test('should throw error when title is missing', () => {
                const config = { owner: 'user', repo: 'repo' };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'title']))
                    .toThrow('Missing required config field: title');
            });
        });

        describe('execute', () => {
            test('should create issue successfully with all fields', async () => {
                const mockResponse = {
                    number: 42,
                    html_url: 'https://github.com/user/repo/issues/42',
                    title: 'Bug report'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repository',
                    title: 'Bug report',
                    body: 'This is a bug',
                    labels: 'bug, priority-high'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    issueNumber: 42,
                    issueUrl: 'https://github.com/user/repo/issues/42'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.github.com/repos/user/repository/issues',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Accept': 'application/vnd.github+json',
                            'X-GitHub-Api-Version': '2022-11-28',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            title: 'Bug report',
                            body: 'This is a bug',
                            labels: ['bug', 'priority-high']
                        })
                    }
                );
            });

            test('should create issue with only required fields', async () => {
                const mockResponse = {
                    number: 1,
                    html_url: 'https://github.com/user/repo/issues/1',
                    title: 'Feature request'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    title: 'Feature request'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.issueNumber).toBe(1);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body).toEqual({ title: 'Feature request' });
            });

            test('should parse comma-separated labels correctly', async () => {
                const mockResponse = {
                    number: 5,
                    html_url: 'https://github.com/user/repo/issues/5'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    title: 'Test',
                    labels: 'bug, enhancement, good first issue'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.labels).toEqual(['bug', 'enhancement', 'good first issue']);
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    title: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('GitHub OAuth connection required');
            });

            test('should throw error when GitHub API returns error', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Not Found'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'nonexistent',
                    title: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create issue: 404 - Not Found');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    title: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network error');
            });

            test('should include correct GitHub API headers', async () => {
                const mockResponse = { number: 1, html_url: 'https://test.com' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    title: 'Test'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const headers = callArgs[1].headers;

                expect(headers['Authorization']).toBe('Bearer test-token');
                expect(headers['Accept']).toBe('application/vnd.github+json');
                expect(headers['X-GitHub-Api-Version']).toBe('2022-11-28');
            });
        });
    });

    describe('CreateCommentAction', () => {
        const action = new CreateCommentAction();

        describe('validateConfig', () => {
            test('should pass validation with all required fields', () => {
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    issueNumber: '42',
                    body: 'Comment text'
                };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'issueNumber', 'body'])).not.toThrow();
            });

            test('should throw error when issueNumber is missing', () => {
                const config = { owner: 'user', repo: 'repo', body: 'Text' };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'issueNumber', 'body']))
                    .toThrow('Missing required config field: issueNumber');
            });

            test('should throw error when body is missing', () => {
                const config = { owner: 'user', repo: 'repo', issueNumber: '42' };
                expect(() => action.validateConfig(config, ['owner', 'repo', 'issueNumber', 'body']))
                    .toThrow('Missing required config field: body');
            });
        });

        describe('execute', () => {
            test('should create comment successfully', async () => {
                const mockResponse = {
                    id: 12345,
                    html_url: 'https://github.com/user/repo/issues/42#issuecomment-12345',
                    body: 'Great work!'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repository',
                    issueNumber: '42',
                    body: 'Great work!'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    commentId: 12345,
                    commentUrl: 'https://github.com/user/repo/issues/42#issuecomment-12345'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.github.com/repos/user/repository/issues/42/comments',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Accept': 'application/vnd.github+json',
                            'X-GitHub-Api-Version': '2022-11-28',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ body: 'Great work!' })
                    }
                );
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    issueNumber: '42',
                    body: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('GitHub OAuth connection required');
            });

            test('should throw error when issue does not exist', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Issue not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    issueNumber: '999',
                    body: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create comment: 404 - Issue not found');
            });

            test('should throw error when unauthorized', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Forbidden'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    issueNumber: '42',
                    body: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create comment: 403 - Forbidden');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection timeout'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    issueNumber: '42',
                    body: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Connection timeout');
            });

            test('should handle different issue number formats', async () => {
                const mockResponse = { id: 1, html_url: 'https://test.com' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    owner: 'user',
                    repo: 'repo',
                    issueNumber: 42, // Number instead of string
                    body: 'Comment'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[0]).toContain('/issues/42/comments');
            });
        });
    });
});
