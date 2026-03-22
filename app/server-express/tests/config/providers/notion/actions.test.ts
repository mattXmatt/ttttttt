import { CreatePageAction } from '../../../../src/config/providers/notion/notion/actions/create-page';
import { UpdatePageAction } from '../../../../src/config/providers/notion/notion/actions/update-page';

// Mock global fetch
global.fetch = jest.fn();

describe('Notion Actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('CreatePageAction', () => {
        const action = new CreatePageAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = { parentId: 'parent123', title: 'New Page' };
                expect(() => action.validateConfig(config, ['parentId', 'title'])).not.toThrow();
            });

            test('should throw error when parentId is missing', () => {
                const config = { title: 'New Page' };
                expect(() => action.validateConfig(config, ['parentId', 'title']))
                    .toThrow('Missing required config field: parentId');
            });

            test('should throw error when title is missing', () => {
                const config = { parentId: 'parent123' };
                expect(() => action.validateConfig(config, ['parentId', 'title']))
                    .toThrow('Missing required config field: title');
            });
        });

        describe('execute', () => {
            test('should create page successfully with all fields', async () => {
                const mockResponse = {
                    id: 'page123',
                    url: 'https://notion.so/page123',
                    properties: {
                        title: {
                            title: [{ text: { content: 'New Page' } }]
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'New Page',
                    content: 'This is the page content'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    pageId: 'page123',
                    url: 'https://notion.so/page123'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.notion.com/v1/pages',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Notion-Version': '2022-06-28',
                            'Content-Type': 'application/json'
                        },
                        body: expect.stringContaining('New Page')
                    }
                );

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.parent.page_id).toBe('parent123');
                expect(body.properties.title.title[0].text.content).toBe('New Page');
                expect(body.children[0].paragraph.rich_text[0].text.content).toBe('This is the page content');
            });

            test('should create page with only required fields (no content)', async () => {
                const mockResponse = {
                    id: 'page456',
                    url: 'https://notion.so/page456'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Simple Page'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.pageId).toBe('page456');

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.children).toBeUndefined();
            });

            test('should create page with empty content string', async () => {
                const mockResponse = {
                    id: 'page789',
                    url: 'https://notion.so/page789'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Page',
                    content: ''
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.children).toBeUndefined();
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    parentId: 'parent123',
                    title: 'Page'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Notion OAuth connection required');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Parent page not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'nonexistent',
                    title: 'Page'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create page: 404 - Parent page not found');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Page'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network error');
            });

            test('should include correct Notion API version header', async () => {
                const mockResponse = { id: 'page123', url: 'https://notion.so/page123' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Page'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].headers['Notion-Version']).toBe('2022-06-28');
            });

            test('should handle special characters in title', async () => {
                const mockResponse = { id: 'page123', url: 'https://notion.so/page123' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Page with émojis  and symbols ✨'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.properties.title.title[0].text.content).toBe('Page with émojis  and symbols ✨');
            });

            test('should handle long content', async () => {
                const longContent = 'A'.repeat(10000);
                const mockResponse = { id: 'page123', url: 'https://notion.so/page123' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Long Page',
                    content: longContent
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.children[0].paragraph.rich_text[0].text.content).toBe(longContent);
            });

            test('should handle unauthorized error', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 401,
                    text: async () => 'Unauthorized'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = {
                    parentId: 'parent123',
                    title: 'Page'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create page: 401 - Unauthorized');
            });
        });
    });

    describe('UpdatePageAction', () => {
        const action = new UpdatePageAction();

        describe('validateConfig', () => {
            test('should pass validation with required field', () => {
                const config = { pageId: 'page123' };
                expect(() => action.validateConfig(config, ['pageId'])).not.toThrow();
            });

            test('should throw error when pageId is missing', () => {
                const config = { title: 'New Title' };
                expect(() => action.validateConfig(config, ['pageId']))
                    .toThrow('Missing required config field: pageId');
            });
        });

        describe('execute', () => {
            test('should update page with new title', async () => {
                const mockResponse = {
                    id: 'page123',
                    properties: {
                        title: {
                            title: [{ text: { content: 'Updated Title' } }]
                        }
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'page123',
                    title: 'Updated Title'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    pageId: 'page123'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.notion.com/v1/pages/page123',
                    {
                        method: 'PATCH',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Notion-Version': '2022-06-28',
                            'Content-Type': 'application/json'
                        },
                        body: expect.stringContaining('Updated Title')
                    }
                );

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.properties.title.title[0].text.content).toBe('Updated Title');
            });

            test('should update page with pageId only (no title)', async () => {
                const mockResponse = {
                    id: 'page456',
                    properties: {}
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'page456'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.pageId).toBe('page456');

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.properties).toEqual({});
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    pageId: 'page123',
                    title: 'Updated'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Notion OAuth connection required');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Page not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'nonexistent',
                    title: 'Updated'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to update page: 404 - Page not found');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection timeout'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'page123',
                    title: 'Updated'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Connection timeout');
            });

            test('should include correct headers', async () => {
                const mockResponse = { id: 'page123' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'page123',
                    title: 'Updated'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].headers['Authorization']).toBe('Bearer test-token');
                expect(callArgs[1].headers['Notion-Version']).toBe('2022-06-28');
                expect(callArgs[1].method).toBe('PATCH');
            });

            test('should handle special characters in title', async () => {
                const mockResponse = { id: 'page123' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'page123',
                    title: 'Updated  with émojis ✨'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.properties.title.title[0].text.content).toBe('Updated  with émojis ✨');
            });

            test('should handle unauthorized error', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Forbidden'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = {
                    pageId: 'page123',
                    title: 'Updated'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to update page: 403 - Forbidden');
            });

            test('should use correct API endpoint format', async () => {
                const mockResponse = { id: 'page-with-dashes' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    pageId: 'page-with-dashes',
                    title: 'Test'
                };

                await action.execute(connection, config);

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.notion.com/v1/pages/page-with-dashes',
                    expect.any(Object)
                );
            });
        });
    });
});
