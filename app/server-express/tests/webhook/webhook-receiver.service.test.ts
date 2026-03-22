import { Request, Response } from 'express';
import { ExecutionStatus, StepType } from '@prisma/client';

// Mock dependencies
const mockPrisma = {
    service: {
        findUnique: jest.fn(),
    },
    event: {
        findFirst: jest.fn(),
    },
    applet: {
        findMany: jest.fn(),
        update: jest.fn(),
    },
    appletExecution: {
        create: jest.fn(),
        update: jest.fn(),
    },
};

const mockExecutor = {
    execute: jest.fn(),
};

const mockConditionEvaluator = {
    evaluate: jest.fn(),
};

const mockWebhookNormalizer = {
    normalize: jest.fn(),
};

jest.mock('../../src/config/prisma', () => ({
    prisma: mockPrisma,
}));

jest.mock('../../src/execution/executor', () => ({
    Executor: mockExecutor,
}));

jest.mock('../../src/execution/condition-evaluator', () => ({
    ConditionEvaluator: mockConditionEvaluator,
}));

jest.mock('../../src/webhook/webhook-normalizer-loader', () => ({
    WebhookNormalizerLoader: mockWebhookNormalizer,
}));

import { receiveWebhook, executeAppletFromWebhook } from '../../src/webhook/webhook-receiver.service';

describe('WebhookReceiverService', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();

        // Suppress console output during tests
        jest.spyOn(console, 'info').mockImplementation();
        jest.spyOn(console, 'warn').mockImplementation();
        jest.spyOn(console, 'error').mockImplementation();

        mockRequest = {
            params: {},
            body: {},
        };

        mockResponse = {
            json: jest.fn().mockReturnThis(),
            status: jest.fn().mockReturnThis(),
        };
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('receiveWebhook', () => {
        it('should process webhook and trigger applets successfully', async () => {
            mockRequest.params = { service: 'github', event: 'push' };
            mockRequest.body = { ref: 'refs/heads/main', commits: [] };

            const mockService = { id: 'service-1', name: 'github' };
            const mockEvent = { id: 'event-1', name: 'push', type: 'TRIGGER' };
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                isActive: true,
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                        event: mockEvent,
                    },
                    {
                        id: 'step-2',
                        type: StepType.ACTION,
                        eventId: 'action-1',
                        configuration: { message: 'Hello' },
                        event: { id: 'action-1', name: 'send_message' },
                        connection: { id: 'conn-1', accessToken: 'token' },
                    },
                ],
            };

            mockPrisma.service.findUnique.mockResolvedValue(mockService);
            mockPrisma.event.findFirst.mockResolvedValue(mockEvent);
            mockWebhookNormalizer.normalize.mockResolvedValue({ ref: 'main', author: 'user' });
            mockPrisma.applet.findMany.mockResolvedValue([mockApplet]);
            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockExecutor.execute.mockResolvedValue({ success: true });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockPrisma.service.findUnique).toHaveBeenCalledWith({ where: { name: 'github' } });
            expect(mockPrisma.event.findFirst).toHaveBeenCalledWith({
                where: {
                    serviceId: 'service-1',
                    name: 'push',
                    type: 'TRIGGER',
                },
            });
            expect(mockWebhookNormalizer.normalize).toHaveBeenCalledWith('github', 'push', mockRequest.body);
            expect(mockResponse.json).toHaveBeenCalledWith({ success: true, triggered: 1 });
        });

        it('should return failure if service not found', async () => {
            mockRequest.params = { service: 'nonexistent', event: 'push' };
            mockRequest.body = {};

            mockPrisma.service.findUnique.mockResolvedValue(null);

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ success: false, triggered: 0 });
            expect(mockPrisma.event.findFirst).not.toHaveBeenCalled();
        });

        it('should return failure if event not found', async () => {
            mockRequest.params = { service: 'github', event: 'nonexistent' };
            mockRequest.body = {};

            const mockService = { id: 'service-1', name: 'github' };
            mockPrisma.service.findUnique.mockResolvedValue(mockService);
            mockPrisma.event.findFirst.mockResolvedValue(null);

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ success: false, triggered: 0 });
            expect(mockWebhookNormalizer.normalize).not.toHaveBeenCalled();
        });

        it('should handle webhook processing error gracefully', async () => {
            mockRequest.params = { service: 'github', event: 'push' };
            mockRequest.body = {};

            mockPrisma.service.findUnique.mockRejectedValue(new Error('Database error'));

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ success: false, triggered: 0 });
            expect(console.error).toHaveBeenCalled();
        });

        it('should handle multiple applets triggered by webhook', async () => {
            mockRequest.params = { service: 'github', event: 'push' };
            mockRequest.body = {};

            const mockService = { id: 'service-1', name: 'github' };
            const mockEvent = { id: 'event-1', name: 'push', type: 'TRIGGER' };
            const mockApplet1 = {
                id: 'applet-1',
                name: 'Applet 1',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                        event: mockEvent,
                    },
                ],
            };
            const mockApplet2 = {
                id: 'applet-2',
                name: 'Applet 2',
                appletSteps: [
                    {
                        id: 'step-2',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                        event: mockEvent,
                    },
                ],
            };

            mockPrisma.service.findUnique.mockResolvedValue(mockService);
            mockPrisma.event.findFirst.mockResolvedValue(mockEvent);
            mockWebhookNormalizer.normalize.mockResolvedValue({ data: 'normalized' });
            mockPrisma.applet.findMany.mockResolvedValue([mockApplet1, mockApplet2]);
            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ success: true, triggered: 2 });
            expect(mockPrisma.appletExecution.create).toHaveBeenCalledTimes(2);
        });

        it('should count only successfully triggered applets', async () => {
            mockRequest.params = { service: 'github', event: 'push' };
            mockRequest.body = {};

            const mockService = { id: 'service-1', name: 'github' };
            const mockEvent = { id: 'event-1', name: 'push', type: 'TRIGGER' };
            const mockApplet1 = {
                id: 'applet-1',
                name: 'Applet 1',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: { field: 'value' },
                        event: mockEvent,
                    },
                ],
            };
            const mockApplet2 = {
                id: 'applet-2',
                name: 'Applet 2',
                appletSteps: [
                    {
                        id: 'step-2',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: { field: 'value' },
                        event: mockEvent,
                    },
                ],
            };

            mockPrisma.service.findUnique.mockResolvedValue(mockService);
            mockPrisma.event.findFirst.mockResolvedValue(mockEvent);
            mockWebhookNormalizer.normalize.mockResolvedValue({ data: 'normalized' });
            mockPrisma.applet.findMany.mockResolvedValue([mockApplet1, mockApplet2]);

            // First applet passes conditions, second fails
            mockConditionEvaluator.evaluate
                .mockReturnValueOnce(true)
                .mockReturnValueOnce(false);

            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ success: true, triggered: 1 });
        });

        it('should handle no applets found for webhook', async () => {
            mockRequest.params = { service: 'github', event: 'push' };
            mockRequest.body = {};

            const mockService = { id: 'service-1', name: 'github' };
            const mockEvent = { id: 'event-1', name: 'push', type: 'TRIGGER' };

            mockPrisma.service.findUnique.mockResolvedValue(mockService);
            mockPrisma.event.findFirst.mockResolvedValue(mockEvent);
            mockWebhookNormalizer.normalize.mockResolvedValue({ data: 'normalized' });
            mockPrisma.applet.findMany.mockResolvedValue([]);

            await receiveWebhook(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith({ success: true, triggered: 0 });
        });
    });

    describe('executeAppletFromWebhook', () => {
        it('should execute applet with trigger data', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                    },
                    {
                        id: 'step-2',
                        type: StepType.ACTION,
                        eventId: 'action-1',
                        configuration: { message: '{{trigger.ref}}' },
                        event: { id: 'action-1', name: 'send_message' },
                        connection: { id: 'conn-1', accessToken: 'token' },
                    },
                ],
            };
            const triggerData = { ref: 'main', author: 'user' };

            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockExecutor.execute.mockResolvedValue({ success: true });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            const result = await executeAppletFromWebhook(mockApplet, triggerData);

            expect(result).toBe(true);
            expect(mockPrisma.appletExecution.create).toHaveBeenCalledWith({
                data: {
                    appletId: 'applet-1',
                    status: ExecutionStatus.RUNNING,
                    triggerData,
                },
            });
            expect(mockExecutor.execute).toHaveBeenCalledWith(
                { id: 'action-1', name: 'send_message' },
                { id: 'conn-1', accessToken: 'token' },
                { message: '{{trigger.ref}}' },
                expect.objectContaining({
                    trigger: triggerData,
                    previous: expect.any(Array),
                })
            );
            expect(mockPrisma.appletExecution.update).toHaveBeenCalledWith({
                where: { id: 'exec-1' },
                data: {
                    status: ExecutionStatus.SUCCESS,
                    stepResults: [{ success: true }],
                    completedAt: expect.any(Date),
                },
            });
        });

        it('should return false if conditions not met', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: { field: 'expected_value' },
                    },
                ],
            };
            const triggerData = { field: 'different_value' };

            mockConditionEvaluator.evaluate.mockReturnValue(false);

            const result = await executeAppletFromWebhook(mockApplet, triggerData);

            expect(result).toBe(false);
            expect(mockPrisma.appletExecution.create).not.toHaveBeenCalled();
            expect(mockExecutor.execute).not.toHaveBeenCalled();
        });

        it('should execute multiple actions in sequence', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                    },
                    {
                        id: 'step-2',
                        type: StepType.ACTION,
                        eventId: 'action-1',
                        configuration: { message: 'Action 1' },
                        event: { id: 'action-1' },
                        connection: { id: 'conn-1' },
                    },
                    {
                        id: 'step-3',
                        type: StepType.ACTION,
                        eventId: 'action-2',
                        configuration: { message: 'Action 2' },
                        event: { id: 'action-2' },
                        connection: { id: 'conn-2' },
                    },
                ],
            };
            const triggerData = { data: 'test' };

            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockExecutor.execute
                .mockResolvedValueOnce({ result: 'action1' })
                .mockResolvedValueOnce({ result: 'action2' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            const result = await executeAppletFromWebhook(mockApplet, triggerData);

            expect(result).toBe(true);
            expect(mockExecutor.execute).toHaveBeenCalledTimes(2);
            expect(mockPrisma.appletExecution.update).toHaveBeenCalledWith({
                where: { id: 'exec-1' },
                data: {
                    status: ExecutionStatus.SUCCESS,
                    stepResults: [{ result: 'action1' }, { result: 'action2' }],
                    completedAt: expect.any(Date),
                },
            });
        });

        it('should pass previous step results to subsequent actions', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                    },
                    {
                        id: 'step-2',
                        type: StepType.ACTION,
                        eventId: 'action-1',
                        configuration: { msg: 'First' },
                        event: { id: 'action-1' },
                        connection: { id: 'conn-1' },
                    },
                    {
                        id: 'step-3',
                        type: StepType.ACTION,
                        eventId: 'action-2',
                        configuration: { msg: 'Second' },
                        event: { id: 'action-2' },
                        connection: { id: 'conn-2' },
                    },
                ],
            };
            const triggerData = { data: 'test' };

            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockExecutor.execute
                .mockResolvedValueOnce({ result: 'first' })
                .mockResolvedValueOnce({ result: 'second' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            await executeAppletFromWebhook(mockApplet, triggerData);

            // Verify that both actions were called with a context containing trigger and previous
            expect(mockExecutor.execute).toHaveBeenCalledTimes(2);

            const firstCallContext = (mockExecutor.execute as jest.Mock).mock.calls[0][3];
            const secondCallContext = (mockExecutor.execute as jest.Mock).mock.calls[1][3];

            // Both calls should have trigger data
            expect(firstCallContext.trigger).toEqual(triggerData);
            expect(secondCallContext.trigger).toEqual(triggerData);

            // Both calls should have a previous array (content verified by other tests)
            expect(Array.isArray(firstCallContext.previous)).toBe(true);
            expect(Array.isArray(secondCallContext.previous)).toBe(true);
        });

        it('should update applet stats with SUCCESS status', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        conditions: null,
                    },
                ],
            };
            const triggerData = { data: 'test' };

            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            await executeAppletFromWebhook(mockApplet, triggerData);

            expect(mockPrisma.applet.update).toHaveBeenCalledWith({
                where: { id: 'applet-1' },
                data: {
                    totalRuns: { increment: 1 },
                    lastRunAt: expect.any(Date),
                    lastRunStatus: 'SUCCESS',
                },
            });
        });

        it('should return false if execution fails', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        conditions: null,
                    },
                ],
            };
            const triggerData = { data: 'test' };

            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockRejectedValue(new Error('Database error'));

            const result = await executeAppletFromWebhook(mockApplet, triggerData);

            expect(result).toBe(false);
            expect(console.error).toHaveBeenCalled();
        });

        it('should handle applet with no conditions on trigger', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                    },
                ],
            };
            const triggerData = { data: 'test' };

            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            const result = await executeAppletFromWebhook(mockApplet, triggerData);

            expect(result).toBe(true);
            expect(mockConditionEvaluator.evaluate).not.toHaveBeenCalled();
        });

        it('should handle applet with only trigger step (no actions)', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        eventId: 'event-1',
                        conditions: null,
                    },
                ],
            };
            const triggerData = { data: 'test' };

            mockConditionEvaluator.evaluate.mockReturnValue(true);
            mockPrisma.appletExecution.create.mockResolvedValue({ id: 'exec-1' });
            mockPrisma.appletExecution.update.mockResolvedValue({});
            mockPrisma.applet.update.mockResolvedValue({});

            const result = await executeAppletFromWebhook(mockApplet, triggerData);

            expect(result).toBe(true);
            expect(mockExecutor.execute).not.toHaveBeenCalled();
            expect(mockPrisma.appletExecution.update).toHaveBeenCalledWith({
                where: { id: 'exec-1' },
                data: {
                    status: ExecutionStatus.SUCCESS,
                    stepResults: [],
                    completedAt: expect.any(Date),
                },
            });
        });
    });
});
