import { Request, Response } from 'express';

// Mock AppletService
const mockCreateApplet = jest.fn();
const mockUpdateApplet = jest.fn();
const mockGetAppletById = jest.fn();
const mockGetAllApplets = jest.fn();
const mockDeleteApplet = jest.fn();
const mockGetAppletsByUserId = jest.fn();
const mockGetAppletsByService = jest.fn();

jest.mock('../../src/applet/applet.service', () => ({
    AppletService: jest.fn().mockImplementation(() => ({
        createApplet: mockCreateApplet,
        updateApplet: mockUpdateApplet,
        getAppletById: mockGetAppletById,
        getAllApplets: mockGetAllApplets,
        deleteApplet: mockDeleteApplet,
        getAppletsByUserId: mockGetAppletsByUserId,
        getAppletsByService: mockGetAppletsByService,
    }))
}));

import { AppletController } from '../../src/applet/applet.controller';

describe('AppletController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();

        mockRequest = {
            body: {},
            params: {},
            query: {}
        };

        mockResponse = {
            json: jest.fn().mockReturnThis(),
            status: jest.fn().mockReturnThis(),
            locals: {
                user: { id: 1 }
            }
        };
    });

    describe('createApplet', () => {
        it('should create applet successfully', async () => {
            const appletData = {
                name: 'Test Applet',
                triggerEventId: 'trigger-1',
                actions: []
            };

            mockRequest.body = appletData;

            mockCreateApplet.mockResolvedValue({
                success: true,
                message: 'Applet created',
                result: { id: 'applet-1', ...appletData }
            });

            await AppletController.createApplet(mockRequest as Request, mockResponse as Response);

            expect(mockCreateApplet).toHaveBeenCalledWith(appletData, 1);
            expect(mockResponse.status).toHaveBeenCalledWith(201);
            expect(mockResponse.json).toHaveBeenCalledWith({
                applet: expect.objectContaining({ success: true })
            });
        });

        it('should handle creation failure', async () => {
            mockRequest.body = { name: 'Test' };

            mockCreateApplet.mockResolvedValue({
                success: false,
                message: 'Missing required fields'
            });

            await AppletController.createApplet(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
        });

        it('should handle internal server error', async () => {
            mockRequest.body = { name: 'Test' };

            mockCreateApplet.mockRejectedValue(new Error('Database error'));

            await AppletController.createApplet(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(500);
            expect(mockResponse.json).toHaveBeenCalledWith({ message: 'Internal Server Error' });
        });
    });

    describe('updateApplet', () => {
        it('should update applet successfully', async () => {
            mockRequest.params = { id: 'applet-1' };
            mockRequest.body = { name: 'Updated Name' };

            mockUpdateApplet.mockResolvedValue({
                success: true,
                message: 'Applet updated',
                result: { id: 'applet-1', name: 'Updated Name' }
            });

            await AppletController.updateApplet(mockRequest as any, mockResponse as Response);

            expect(mockUpdateApplet).toHaveBeenCalledWith('applet-1', { name: 'Updated Name' }, 1);
            expect(mockResponse.status).toHaveBeenCalledWith(200);
        });

        it('should handle forbidden access', async () => {
            mockRequest.params = { id: 'applet-1' };
            mockRequest.body = { name: 'Updated' };

            mockUpdateApplet.mockResolvedValue({
                success: false,
                message: 'Forbidden: Not your applet'
            });

            await AppletController.updateApplet(mockRequest as any, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(403);
        });

        it('should handle not found', async () => {
            mockRequest.params = { id: 'nonexistent' };
            mockRequest.body = { name: 'Updated' };

            mockUpdateApplet.mockResolvedValue({
                success: false,
                message: 'Applet not found'
            });

            await AppletController.updateApplet(mockRequest as any, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(404);
        });
    });

    describe('getAppletById', () => {
        it('should get applet by id successfully', async () => {
            mockRequest.params = { id: 'applet-1' };

            mockGetAppletById.mockResolvedValue({
                success: true,
                result: { id: 'applet-1', name: 'Test Applet' }
            });

            await AppletController.getAppletById(mockRequest as any, mockResponse as Response);

            expect(mockGetAppletById).toHaveBeenCalledWith('applet-1');
            expect(mockResponse.status).toHaveBeenCalledWith(200);
        });

        it('should handle applet not found', async () => {
            mockRequest.params = { id: 'nonexistent' };

            mockGetAppletById.mockResolvedValue({
                success: false,
                message: 'Applet not found'
            });

            await AppletController.getAppletById(mockRequest as any, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
        });
    });

    describe('getApplets', () => {
        it('should get all applets successfully', async () => {
            mockGetAllApplets.mockResolvedValue({
                success: true,
                result: [
                    { id: 'applet-1', name: 'Applet 1' },
                    { id: 'applet-2', name: 'Applet 2' }
                ]
            });

            await AppletController.getApplets(mockRequest as Request, mockResponse as Response);

            expect(mockGetAllApplets).toHaveBeenCalled();
            expect(mockResponse.status).toHaveBeenCalledWith(200);
        });
    });

    describe('deleteApplet', () => {
        it('should delete applet successfully', async () => {
            mockRequest.params = { id: 'applet-1' };

            mockDeleteApplet.mockResolvedValue({
                success: true,
                message: 'Applet deleted'
            });

            await AppletController.deleteApplet(mockRequest as any, mockResponse as Response);

            expect(mockDeleteApplet).toHaveBeenCalledWith('applet-1', 1);
            expect(mockResponse.status).toHaveBeenCalledWith(200);
        });

        it('should handle forbidden deletion', async () => {
            mockRequest.params = { id: 'applet-1' };

            mockDeleteApplet.mockResolvedValue({
                success: false,
                message: 'Forbidden: Not your applet'
            });

            await AppletController.deleteApplet(mockRequest as any, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(403);
        });

        it('should handle not found deletion', async () => {
            mockRequest.params = { id: 'nonexistent' };

            mockDeleteApplet.mockResolvedValue({
                success: false,
                message: 'Applet not found'
            });

            await AppletController.deleteApplet(mockRequest as any, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(404);
        });
    });

    describe('getAppletsByUserId', () => {
        it('should get user applets successfully', async () => {
            mockGetAppletsByUserId.mockResolvedValue({
                success: true,
                result: [
                    { id: 'applet-1', name: 'My Applet 1' },
                    { id: 'applet-2', name: 'My Applet 2' }
                ]
            });

            await AppletController.getAppletsByUserId(mockRequest as Request, mockResponse as Response);

            expect(mockGetAppletsByUserId).toHaveBeenCalledWith(1);
            expect(mockResponse.status).toHaveBeenCalledWith(200);
        });

        it('should handle no applets found', async () => {
            mockGetAppletsByUserId.mockResolvedValue({
                success: true,
                result: []
            });

            await AppletController.getAppletsByUserId(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(200);
        });
    });
});
