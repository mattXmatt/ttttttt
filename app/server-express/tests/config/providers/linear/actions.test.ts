import { CreateIssueAction } from '../../../../src/config/providers/linear/linear/actions/create-issue';
import { UpdateIssueAction } from '../../../../src/config/providers/linear/linear/actions/update-issue';

// Mock global fetch
global.fetch = jest.fn();

describe('Linear Actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('CreateIssueAction', () => {
        const action = new CreateIssueAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = { title: 'Bug fix' };
                expect(() => action.validateConfig(config, ['title'])).not.toThrow();
            });

            test('should throw error when title is missing', () => {
                const config = { description: 'Some description' };
                expect(() => action.validateConfig(config, ['title']))
                    .toThrow('Missing required config field: title');
            });

            test('should throw error when title is empty string', () => {
                const config = { title: '' };
                expect(() => action.validateConfig(config, ['title']))
                    .toThrow('Missing required config field: title');
            });
        });

        describe('execute', () => {
            test('should create issue successfully with all fields', async () => {
                const mockResponse = {
                    data: {
                        issueCreate: {
                            success: true,
                            issue: {
                                id: 'ISS-123',
                                title: 'Bug fix',
                                url: 'https://linear.app/team/issue/ISS-123'
                            }
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    title: 'Bug fix',
                    description: 'Fix critical bug',
                    teamId: 'TEAM-123'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    issueId: 'ISS-123',
                    url: 'https://linear.app/team/issue/ISS-123'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.linear.app/graphql',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: expect.stringContaining('IssueCreate')
                    }
                );
            });

            test('should create issue with only title (optional fields)', async () => {
                const mockResponse = {
                    data: {
                        issueCreate: {
                            success: true,
                            issue: {
                                id: 'ISS-456',
                                title: 'Feature request',
                                url: 'https://linear.app/team/issue/ISS-456'
                            }
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { title: 'Feature request' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.issueId).toBe('ISS-456');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { title: 'Bug fix' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Linear OAuth connection required');
            });

            test('should throw error when title is missing', async () => {
                const connection = { accessToken: 'test-token' };
                const config = { description: 'No title' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Missing required config field: title');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401
                });

                const connection = { accessToken: 'invalid-token' };
                const config = { title: 'Test' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create issue: 401');
            });

            test('should handle GraphQL errors gracefully', async () => {
                const mockResponse = {
                    data: {
                        issueCreate: {
                            success: false,
                            issue: null
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { title: 'Test' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(false);
                expect(result.issueId).toBe('');
                expect(result.url).toBe('');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const connection = { accessToken: 'test-token' };
                const config = { title: 'Test' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network error');
            });

            test('should send correct GraphQL mutation', async () => {
                const mockResponse = {
                    data: {
                        issueCreate: {
                            success: true,
                            issue: { id: 'ISS-1', title: 'Test', url: 'https://test.com' }
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    title: 'Test Issue',
                    description: 'Test Description',
                    teamId: 'TEAM-1'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.query).toContain('mutation IssueCreate');
                expect(body.variables).toEqual({
                    title: 'Test Issue',
                    description: 'Test Description',
                    teamId: 'TEAM-1'
                });
            });
        });
    });

    describe('UpdateIssueAction', () => {
        const action = new UpdateIssueAction();

        describe('execute', () => {
            test('should update issue successfully with all fields', async () => {
                const mockResponse = {
                    data: {
                        issueUpdate: {
                            success: true,
                            issue: { id: 'ISS-123' }
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    issueId: 'ISS-123',
                    title: 'Updated title',
                    description: 'Updated description'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({ success: true });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.linear.app/graphql',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: expect.stringContaining('IssueUpdate')
                    }
                );
            });

            test('should update issue with only title', async () => {
                const mockResponse = {
                    data: {
                        issueUpdate: {
                            success: true,
                            issue: { id: 'ISS-123' }
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    issueId: 'ISS-123',
                    title: 'New title'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.variables).toEqual({
                    id: 'ISS-123',
                    title: 'New title'
                });
            });

            test('should update issue with only description', async () => {
                const mockResponse = {
                    data: {
                        issueUpdate: {
                            success: true,
                            issue: { id: 'ISS-123' }
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    issueId: 'ISS-123',
                    description: 'New description'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.variables).toEqual({
                    id: 'ISS-123',
                    description: 'New description'
                });
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { issueId: 'ISS-123', title: 'Test' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Linear OAuth connection required');
            });

            test('should throw error when issueId is missing', async () => {
                const connection = { accessToken: 'test-token' };
                const config = { title: 'Test' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('issueId is required');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404
                });

                const connection = { accessToken: 'test-token' };
                const config = { issueId: 'ISS-999', title: 'Test' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to update issue: 404');
            });

            test('should handle unsuccessful GraphQL response', async () => {
                const mockResponse = {
                    data: {
                        issueUpdate: {
                            success: false,
                            issue: null
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { issueId: 'ISS-123', title: 'Test' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(false);
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Timeout'));

                const connection = { accessToken: 'test-token' };
                const config = { issueId: 'ISS-123', title: 'Test' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Timeout');
            });
        });
    });
});
