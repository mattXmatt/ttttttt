import { AddCommentAction } from '../../../../src/config/providers/figma/figma/actions/add-comment';
import { GetFileInfoAction } from '../../../../src/config/providers/figma/figma/actions/get-file-info';

// Mock global fetch
global.fetch = jest.fn();

// Mock console.warn to suppress warnings during tests
const originalWarn = console.warn;
beforeAll(() => {
    console.warn = jest.fn();
});
afterAll(() => {
    console.warn = originalWarn;
});

describe('Figma Actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('AddCommentAction', () => {
        const action = new AddCommentAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = { fileKey: 'abc123', message: 'Great design!' };
                expect(() => action.validateConfig(config, ['fileKey', 'message'])).not.toThrow();
            });

            test('should throw error when fileKey is missing', () => {
                const config = { message: 'Comment' };
                expect(() => action.validateConfig(config, ['fileKey', 'message']))
                    .toThrow('Missing required config field: fileKey');
            });

            test('should throw error when message is missing', () => {
                const config = { fileKey: 'abc123' };
                expect(() => action.validateConfig(config, ['fileKey', 'message']))
                    .toThrow('Missing required config field: message');
            });
        });

        describe('execute', () => {
            test('should add comment successfully without clientMeta', async () => {
                const mockResponse = {
                    id: 'comment123',
                    message: 'Great design!',
                    created_at: '2025-11-01T12:00:00Z'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'abc123def456',
                    message: 'Great design!'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    commentId: 'comment123',
                    message: 'Great design!'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.figma.com/v1/files/abc123def456/comments',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            message: 'Great design!'
                        })
                    }
                );
            });

            test('should add comment with clientMeta position', async () => {
                const mockResponse = {
                    id: 'comment456',
                    message: 'Check this out',
                    client_meta: { x: 100, y: 200 }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'xyz789',
                    message: 'Check this out',
                    clientMeta: JSON.stringify({ x: 100, y: 200 })
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.commentId).toBe('comment456');

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.client_meta).toEqual({ x: 100, y: 200 });
            });

            test('should handle invalid clientMeta JSON gracefully', async () => {
                const mockResponse = {
                    id: 'comment789',
                    message: 'Comment without position'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'file123',
                    message: 'Comment without position',
                    clientMeta: 'invalid-json{{'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(console.warn).toHaveBeenCalledWith('Invalid clientMeta JSON, skipping position');

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.client_meta).toBeUndefined();
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    fileKey: 'abc123',
                    message: 'Test comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Figma OAuth connection required');
            });

            test('should throw error when file does not exist', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'File not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'nonexistent',
                    message: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to add comment: 404 - File not found');
            });

            test('should throw error when unauthorized', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Access denied'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = {
                    fileKey: 'restricted',
                    message: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to add comment: 403 - Access denied');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network timeout'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'file123',
                    message: 'Comment'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network timeout');
            });

            test('should handle long comment messages', async () => {
                const longMessage = 'A'.repeat(5000);
                const mockResponse = {
                    id: 'comment-long',
                    message: longMessage
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'file123',
                    message: longMessage
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.message).toBe(longMessage);
            });

            test('should handle comments with special characters', async () => {
                const specialMessage = 'Great work! 🎨 Check out the design @john';
                const mockResponse = {
                    id: 'comment-special',
                    message: specialMessage
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'file123',
                    message: specialMessage
                };

                const result = await action.execute(connection, config);

                expect(result.message).toBe(specialMessage);
            });

            test('should add comment to specific node with clientMeta', async () => {
                const mockResponse = {
                    id: 'comment-node',
                    message: 'Update this button'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fileKey: 'design123',
                    message: 'Update this button',
                    clientMeta: JSON.stringify({
                        node_id: '1:123',
                        x: 150,
                        y: 250
                    })
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.client_meta.node_id).toBe('1:123');
            });
        });
    });

    describe('GetFileInfoAction', () => {
        const action = new GetFileInfoAction();

        describe('validateConfig', () => {
            test('should pass validation with required field', () => {
                const config = { fileKey: 'abc123' };
                expect(() => action.validateConfig(config, ['fileKey'])).not.toThrow();
            });

            test('should throw error when fileKey is missing', () => {
                const config = {};
                expect(() => action.validateConfig(config, ['fileKey']))
                    .toThrow('Missing required config field: fileKey');
            });
        });

        describe('execute', () => {
            test('should get file info successfully', async () => {
                const mockResponse = {
                    name: 'My Design',
                    lastModified: '2025-11-01T10:30:00Z',
                    thumbnailUrl: 'https://figma.com/thumbnail.png',
                    version: '123'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'xyz789abc123' };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    fileName: 'My Design',
                    lastModified: '2025-11-01T10:30:00Z',
                    thumbnailUrl: 'https://figma.com/thumbnail.png',
                    version: '123'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.figma.com/v1/files/xyz789abc123',
                    {
                        headers: {
                            'Authorization': 'Bearer test-token'
                        }
                    }
                );
            });

            test('should handle file info without thumbnail', async () => {
                const mockResponse = {
                    name: 'Design Without Thumbnail',
                    lastModified: '2025-10-15T08:00:00Z',
                    version: '42'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'file123' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.thumbnailUrl).toBe('');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { fileKey: 'file123' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Figma OAuth connection required');
            });

            test('should throw error when file does not exist', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'File not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'nonexistent' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to get file info: 404 - File not found');
            });

            test('should throw error when unauthorized', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Access denied'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = { fileKey: 'restricted' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to get file info: 403 - Access denied');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection failed'));

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'file123' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Connection failed');
            });

            test('should get info for collaborative file', async () => {
                const mockResponse = {
                    name: 'Team Collaboration Board',
                    lastModified: '2025-11-01T14:22:33Z',
                    thumbnailUrl: 'https://figma.com/team-thumb.png',
                    version: '567'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'collab-file-key' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.fileName).toBe('Team Collaboration Board');
                expect(result.version).toBe('567');
            });

            test('should handle file names with special characters', async () => {
                const mockResponse = {
                    name: 'Design 🎨 - Component Library (v2.0)',
                    lastModified: '2025-11-01T09:00:00Z',
                    version: '999'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'special-chars' };

                const result = await action.execute(connection, config);

                expect(result.fileName).toBe('Design 🎨 - Component Library (v2.0)');
            });

            test('should use GET method implicitly', async () => {
                const mockResponse = {
                    name: 'Test',
                    lastModified: '2025-11-01T00:00:00Z',
                    version: '1'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { fileKey: 'test123' };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                // GET is the default method when not specified
                expect(callArgs[1].method).toBeUndefined();
            });
        });
    });
});
