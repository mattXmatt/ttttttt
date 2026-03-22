import { AddCommentAction } from '../../../../src/config/providers/linear/linear/actions/add-comment';

// Mock global fetch
global.fetch = jest.fn();

describe('Linear - Add Comment Action', () => {
    let action: AddCommentAction;

    beforeEach(() => {
        action = new AddCommentAction();
        jest.clearAllMocks();
    });

    describe('execute', () => {
        const mockConnection = {
            accessToken: 'linear_test_token',
            provider: 'linear'
        };

        test('should add comment to issue successfully', async () => {
            const mockConfig = {
                issueId: 'ISSUE-123',
                body: 'This is a test comment'
            };

            const mockResponse = {
                data: {
                    commentCreate: {
                        success: true,
                        comment: {
                            id: 'comment-456',
                            body: 'This is a test comment',
                            createdAt: '2024-01-01T10:00:00Z',
                            user: {
                                name: 'Test User'
                            }
                        }
                    }
                }
            };

            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await action.execute(mockConnection, mockConfig);

            expect(global.fetch).toHaveBeenCalledWith(
                'https://api.linear.app/graphql',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Authorization': 'linear_test_token',
                        'Content-Type': 'application/json'
                    })
                })
            );

            expect(result).toMatchObject({
                success: true,
                commentId: 'comment-456'
            });
        });

        test('should handle API error', async () => {
            const mockConfig = {
                issueId: 'ISSUE-123',
                body: 'Test comment'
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
                issueId: 'ISSUE-123',
                body: 'Test comment'
            };

            (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

            const result = await action.execute(mockConnection, mockConfig);

            expect(result).toMatchObject({
                success: false,
                error: expect.any(String)
            });
        });

        test('should handle missing required fields', async () => {
            const mockConfig = {
                issueId: 'ISSUE-123'
                // body is missing
            };

            const result = await action.execute(mockConnection, mockConfig as any);

            expect(result).toMatchObject({
                success: false,
                error: expect.stringContaining('required')
            });
        });
    });
});
