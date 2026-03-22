import { UploadFileAction } from '../../../../src/config/providers/dropbox/dropbox/actions/upload-file';
import { CreateFolderAction } from '../../../../src/config/providers/dropbox/dropbox/actions/create-folder';
import { ShareFileAction } from '../../../../src/config/providers/dropbox/dropbox/actions/share-file';
import { MoveFileAction } from '../../../../src/config/providers/dropbox/dropbox/actions/move-file';

// Mock global fetch
global.fetch = jest.fn();

describe('Dropbox Actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('UploadFileAction', () => {
        const action = new UploadFileAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = { path: '/test.txt', content: 'Hello World' };
                expect(() => action.validateConfig(config, ['path', 'content'])).not.toThrow();
            });

            test('should throw error when path is missing', () => {
                const config = { content: 'Hello' };
                expect(() => action.validateConfig(config, ['path', 'content']))
                    .toThrow('Missing required config field: path');
            });

            test('should throw error when content is missing', () => {
                const config = { path: '/test.txt' };
                expect(() => action.validateConfig(config, ['path', 'content']))
                    .toThrow('Missing required config field: content');
            });
        });

        describe('execute', () => {
            test('should upload file successfully', async () => {
                const mockResponse = {
                    id: 'id:abc123',
                    path_display: '/Documents/test.txt'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    path: '/Documents/test.txt',
                    content: 'File content here'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    fileId: 'id:abc123',
                    path: '/Documents/test.txt'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://content.dropboxapi.com/2/files/upload',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Dropbox-API-Arg': JSON.stringify({
                                path: '/Documents/test.txt',
                                mode: 'add',
                                autorename: true
                            }),
                            'Content-Type': 'application/octet-stream'
                        },
                        body: 'File content here'
                    }
                );
            });

            test('should upload file with binary content', async () => {
                const mockResponse = {
                    id: 'id:binary123',
                    path_display: '/image.png'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const binaryContent = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
                const config = {
                    path: '/image.png',
                    content: binaryContent
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.fileId).toBe('id:binary123');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    path: '/test.txt',
                    content: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Dropbox OAuth connection required');
            });

            test('should throw error when API request fails', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 409,
                    text: async () => 'File already exists'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    path: '/existing.txt',
                    content: 'Content'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to upload file: 409 - File already exists');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network timeout'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    path: '/test.txt',
                    content: 'Test'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network timeout');
            });

            test('should include autorename in API headers', async () => {
                const mockResponse = { id: 'id:123', path_display: '/test.txt' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    path: '/test.txt',
                    content: 'Content'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const apiArg = JSON.parse(callArgs[1].headers['Dropbox-API-Arg']);

                expect(apiArg.autorename).toBe(true);
                expect(apiArg.mode).toBe('add');
            });

            test('should handle large file content', async () => {
                const largeContent = 'A'.repeat(100000);
                const mockResponse = { id: 'id:large', path_display: '/large.txt' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    path: '/large.txt',
                    content: largeContent
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                expect(callArgs[1].body).toBe(largeContent);
            });

            test('should handle paths with special characters', async () => {
                const mockResponse = { id: 'id:special', path_display: '/Documents/file with spaces & symbols.txt' };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    path: '/Documents/file with spaces & symbols.txt',
                    content: 'Content'
                };

                const result = await action.execute(connection, config);

                expect(result.path).toBe('/Documents/file with spaces & symbols.txt');
            });
        });
    });

    describe('CreateFolderAction', () => {
        const action = new CreateFolderAction();

        describe('validateConfig', () => {
            test('should pass validation with required field', () => {
                const config = { path: '/NewFolder' };
                expect(() => action.validateConfig(config, ['path'])).not.toThrow();
            });

            test('should throw error when path is missing', () => {
                const config = {};
                expect(() => action.validateConfig(config, ['path']))
                    .toThrow('Missing required config field: path');
            });
        });

        describe('execute', () => {
            test('should create folder successfully', async () => {
                const mockResponse = {
                    metadata: {
                        id: 'id:folder123',
                        path_display: '/Projects/NewFolder'
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/Projects/NewFolder' };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    folderId: 'id:folder123',
                    path: '/Projects/NewFolder'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.dropboxapi.com/2/files/create_folder_v2',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            path: '/Projects/NewFolder',
                            autorename: false
                        })
                    }
                );
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { path: '/NewFolder' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Dropbox OAuth connection required');
            });

            test('should throw error when folder already exists', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 409,
                    text: async () => 'Folder already exists'
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/ExistingFolder' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to create folder: 409 - Folder already exists');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection lost'));

                const connection = { accessToken: 'test-token' };
                const config = { path: '/Folder' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Connection lost');
            });

            test('should create nested folder paths', async () => {
                const mockResponse = {
                    metadata: {
                        id: 'id:nested',
                        path_display: '/Projects/2025/Q1/Reports'
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/Projects/2025/Q1/Reports' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.path).toBe('/Projects/2025/Q1/Reports');
            });

            test('should set autorename to false', async () => {
                const mockResponse = {
                    metadata: { id: 'id:123', path_display: '/Test' }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/Test' };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.autorename).toBe(false);
            });
        });
    });

    describe('ShareFileAction', () => {
        const action = new ShareFileAction();

        describe('validateConfig', () => {
            test('should pass validation with required field', () => {
                const config = { path: '/document.pdf' };
                expect(() => action.validateConfig(config, ['path'])).not.toThrow();
            });

            test('should throw error when path is missing', () => {
                const config = {};
                expect(() => action.validateConfig(config, ['path']))
                    .toThrow('Missing required config field: path');
            });
        });

        describe('execute', () => {
            test('should create share link successfully', async () => {
                const mockResponse = {
                    url: 'https://www.dropbox.com/s/abc123/document.pdf?dl=0'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/Documents/document.pdf' };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    url: 'https://www.dropbox.com/s/abc123/document.pdf?dl=0'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ path: '/Documents/document.pdf' })
                    }
                );
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = { path: '/file.txt' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Dropbox OAuth connection required');
            });

            test('should throw error when file does not exist', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'File not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/nonexistent.txt' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to share file: 404 - File not found');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Request timeout'));

                const connection = { accessToken: 'test-token' };
                const config = { path: '/file.txt' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Request timeout');
            });

            test('should share folder instead of file', async () => {
                const mockResponse = {
                    url: 'https://www.dropbox.com/sh/xyz789/folder'
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = { path: '/SharedFolder' };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.url).toContain('dropbox.com');
            });

            test('should handle unauthorized access', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'Access denied'
                });

                const connection = { accessToken: 'invalid-token' };
                const config = { path: '/secure.txt' };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to share file: 403 - Access denied');
            });
        });
    });

    describe('MoveFileAction', () => {
        const action = new MoveFileAction();

        describe('validateConfig', () => {
            test('should pass validation with required fields', () => {
                const config = { fromPath: '/old.txt', toPath: '/new.txt' };
                expect(() => action.validateConfig(config, ['fromPath', 'toPath'])).not.toThrow();
            });

            test('should throw error when fromPath is missing', () => {
                const config = { toPath: '/new.txt' };
                expect(() => action.validateConfig(config, ['fromPath', 'toPath']))
                    .toThrow('Missing required config field: fromPath');
            });

            test('should throw error when toPath is missing', () => {
                const config = { fromPath: '/old.txt' };
                expect(() => action.validateConfig(config, ['fromPath', 'toPath']))
                    .toThrow('Missing required config field: toPath');
            });
        });

        describe('execute', () => {
            test('should move file successfully', async () => {
                const mockResponse = {
                    metadata: {
                        id: 'id:moved123',
                        path_display: '/Archive/document.txt'
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/Documents/document.txt',
                    toPath: '/Archive/document.txt'
                };

                const result = await action.execute(connection, config);

                expect(result).toEqual({
                    success: true,
                    fileId: 'id:moved123',
                    newPath: '/Archive/document.txt'
                });

                expect(global.fetch).toHaveBeenCalledWith(
                    'https://api.dropboxapi.com/2/files/move_v2',
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': 'Bearer test-token',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            from_path: '/Documents/document.txt',
                            to_path: '/Archive/document.txt',
                            autorename: false
                        })
                    }
                );
            });

            test('should rename file (move to same folder)', async () => {
                const mockResponse = {
                    metadata: {
                        id: 'id:renamed',
                        path_display: '/Documents/new_name.txt'
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/Documents/old_name.txt',
                    toPath: '/Documents/new_name.txt'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.newPath).toBe('/Documents/new_name.txt');
            });

            test('should throw error when accessToken is missing', async () => {
                const connection = null;
                const config = {
                    fromPath: '/old.txt',
                    toPath: '/new.txt'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Dropbox OAuth connection required');
            });

            test('should throw error when source file does not exist', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    text: async () => 'Source file not found'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/nonexistent.txt',
                    toPath: '/moved.txt'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to move file: 404 - Source file not found');
            });

            test('should throw error when destination already exists', async () => {
                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: false,
                    status: 409,
                    text: async () => 'Destination already exists'
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/file.txt',
                    toPath: '/existing.txt'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Failed to move file: 409 - Destination already exists');
            });

            test('should handle network errors', async () => {
                (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network failure'));

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/a.txt',
                    toPath: '/b.txt'
                };

                await expect(action.execute(connection, config))
                    .rejects.toThrow('Network failure');
            });

            test('should move folder with all contents', async () => {
                const mockResponse = {
                    metadata: {
                        id: 'id:folder',
                        path_display: '/Backup/OldProject'
                    }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/Projects/OldProject',
                    toPath: '/Backup/OldProject'
                };

                const result = await action.execute(connection, config);

                expect(result.success).toBe(true);
                expect(result.newPath).toBe('/Backup/OldProject');
            });

            test('should set autorename to false in API call', async () => {
                const mockResponse = {
                    metadata: { id: 'id:123', path_display: '/new.txt' }
                };

                (global.fetch as jest.Mock).mockResolvedValueOnce({
                    ok: true,
                    json: async () => mockResponse
                });

                const connection = { accessToken: 'test-token' };
                const config = {
                    fromPath: '/old.txt',
                    toPath: '/new.txt'
                };

                await action.execute(connection, config);

                const callArgs = (global.fetch as jest.Mock).mock.calls[0];
                const body = JSON.parse(callArgs[1].body);

                expect(body.autorename).toBe(false);
            });
        });
    });
});
