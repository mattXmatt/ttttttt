import { Request, Response } from 'express';

// Mock ConfigLoaderService
const mockInitialize = jest.fn();
const mockGetAllServices = jest.fn();
const mockGetTriggersByService = jest.fn();
const mockGetActionsByService = jest.fn();

jest.mock('../../src/config/config-loader.service', () => ({
    ConfigLoaderService: {
        initialize: mockInitialize,
        getAllServices: mockGetAllServices,
        getTriggersByService: mockGetTriggersByService,
        getActionsByService: mockGetActionsByService,
    }
}));

// Mock other dependencies
jest.mock('../../src/auth/services/oauth-connection.service');
jest.mock('../../src/middleware/auth-helper');
jest.mock('../../src/config/prisma');

import { AreaController } from '../../src/area/area.controller';

describe('AreaController', () => {
    let areaController: AreaController;
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();
        areaController = new AreaController();

        mockRequest = {
            params: {},
            query: {},
            body: {}
        };

        mockResponse = {
            json: jest.fn().mockReturnThis(),
            status: jest.fn().mockReturnThis(),
        };

        mockInitialize.mockResolvedValue(undefined);
    });

    describe('getServices', () => {
        it('should get all services successfully', async () => {
            const services = [
                { id: 'service-1', name: 'GitHub', displayName: 'GitHub' },
                { id: 'service-2', name: 'Discord', displayName: 'Discord' }
            ];

            mockGetAllServices.mockReturnValue(services);

            await areaController.getServices(mockRequest as Request, mockResponse as Response);

            expect(mockInitialize).toHaveBeenCalled();
            expect(mockGetAllServices).toHaveBeenCalled();
            expect(mockResponse.json).toHaveBeenCalledWith({ services });
        });

        it('should handle empty services', async () => {
            mockGetAllServices.mockReturnValue([]);

            await areaController.getServices(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ services: [] });
        });
    });

    describe('getTriggers', () => {
        it('should get triggers for a service', async () => {
            mockRequest.params = { serviceId: 'github' };

            const triggers = [
                { id: 'new-push', displayName: 'New Push', description: 'Triggered on new push' },
                { id: 'new-pr', displayName: 'New PR', description: 'Triggered on new PR' }
            ];

            mockGetTriggersByService.mockReturnValue(triggers);

            await areaController.getTriggers(mockRequest as Request, mockResponse as Response);

            expect(mockInitialize).toHaveBeenCalled();
            expect(mockGetTriggersByService).toHaveBeenCalledWith('github');
            expect(mockResponse.json).toHaveBeenCalledWith({ triggers });
        });

        it('should handle service with no triggers', async () => {
            mockRequest.params = { serviceId: 'unknown' };

            mockGetTriggersByService.mockReturnValue([]);

            await areaController.getTriggers(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ triggers: [] });
        });
    });

    describe('getActions', () => {
        it('should get actions for a service', async () => {
            mockRequest.params = { serviceId: 'discord' };

            const actions = [
                { id: 'send-message', displayName: 'Send Message', description: 'Send a message' },
                { id: 'send-dm', displayName: 'Send DM', description: 'Send a direct message' }
            ];

            mockGetActionsByService.mockReturnValue(actions);

            await areaController.getActions(mockRequest as Request, mockResponse as Response);

            expect(mockInitialize).toHaveBeenCalled();
            expect(mockGetActionsByService).toHaveBeenCalledWith('discord');
            expect(mockResponse.json).toHaveBeenCalledWith({ actions });
        });

        it('should handle service with no actions', async () => {
            mockRequest.params = { serviceId: 'unknown' };

            mockGetActionsByService.mockReturnValue([]);

            await areaController.getActions(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ actions: [] });
        });
    });

    describe('initialization', () => {
        it('should initialize ConfigLoaderService for each endpoint', async () => {
            mockGetAllServices.mockReturnValue([]);
            mockGetTriggersByService.mockReturnValue([]);
            mockGetActionsByService.mockReturnValue([]);

            // Test getServices
            await areaController.getServices(mockRequest as Request, mockResponse as Response);
            expect(mockInitialize).toHaveBeenCalledTimes(1);

            // Test getTriggers
            mockRequest.params = { serviceId: 'test' };
            await areaController.getTriggers(mockRequest as Request, mockResponse as Response);
            expect(mockInitialize).toHaveBeenCalledTimes(2);

            // Test getActions
            await areaController.getActions(mockRequest as Request, mockResponse as Response);
            expect(mockInitialize).toHaveBeenCalledTimes(3);
        });
    });
});
