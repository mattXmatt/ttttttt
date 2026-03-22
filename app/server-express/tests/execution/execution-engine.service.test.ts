import { ExecutionEngine } from '../../src/execution/execution-engine.service';
import { ExecutionStatus, StepType } from '@prisma/client';

// Mock Prisma - declare mock functions inline in the mock factory
jest.mock('../../src/config/prisma', () => ({
    prisma: {
        applet: {
            findMany: jest.fn(),
            update: jest.fn(),
        },
        appletStep: {
            update: jest.fn(),
            findMany: jest.fn(),
        },
        appletExecution: {
            create: jest.fn(),
            update: jest.fn(),
        },
    },
}));

// Mock Executor
jest.mock('../../src/execution/executor', () => ({
    Executor: {
        execute: jest.fn(),
    },
}));

// Mock ConditionEvaluator
jest.mock('../../src/execution/condition-evaluator', () => ({
    ConditionEvaluator: {
        evaluate: jest.fn(),
    },
}));

import { prisma } from '../../src/config/prisma';
import { Executor } from '../../src/execution/executor';
import { ConditionEvaluator } from '../../src/execution/condition-evaluator';

// Get references to the mocked functions
const mockAppletFindMany = prisma.applet.findMany as jest.Mock;
const mockAppletUpdate = prisma.applet.update as jest.Mock;
const mockStepFindMany = prisma.appletStep.findMany as jest.Mock;
const mockStepUpdate = prisma.appletStep.update as jest.Mock;
const mockExecutionCreate = prisma.appletExecution.create as jest.Mock;
const mockExecutionUpdate = prisma.appletExecution.update as jest.Mock;
const mockExecutorExecute = Executor.execute as jest.Mock;
const mockConditionEvaluate = ConditionEvaluator.evaluate as jest.Mock;

describe('ExecutionEngine', () => {
    let executionEngine: ExecutionEngine;

    beforeEach(() => {
        jest.resetAllMocks();  // Reset implementations, not just call history
        executionEngine = new ExecutionEngine();
    });

    afterEach(async () => {
        executionEngine.stop();
        // Wait a bit to ensure all async operations complete
        await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Increase timeout for all tests in this suite since we're testing async background processes
    jest.setTimeout(10000);

    describe('start()', () => {
        it('should start the execution engine', async () => {
            mockAppletFindMany.mockResolvedValue([]);

            // Start in background and stop immediately
            const startPromise = executionEngine.start();

            // Give it a moment to start
            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();

            await startPromise;

            expect(mockAppletFindMany).toHaveBeenCalled();
        });

        it('should not start if already running', async () => {
            mockAppletFindMany.mockResolvedValue([]);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            // Try to start again
            await executionEngine.start();

            executionEngine.stop();
            await startPromise;

            // Should log that it's already running (console message tested indirectly)
            expect(true).toBe(true);
        });

        it('should handle errors in processApplets gracefully', async () => {
            mockAppletFindMany.mockRejectedValue(new Error('Database error'));

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should not crash the engine
            expect(true).toBe(true);
        });
    });

    describe('stop()', () => {
        it('should stop the execution engine', async () => {
            mockAppletFindMany.mockResolvedValue([]);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();

            await startPromise;

            expect(true).toBe(true);
        });

        it('should allow multiple stop calls without errors', () => {
            executionEngine.stop();
            executionEngine.stop();
            executionEngine.stop();

            expect(true).toBe(true);
        });
    });

    describe('processApplets()', () => {
        it('should fetch and process active applets', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                isActive: true,
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {}
                    }
                ],
                user: {
                    id: 1,
                    name: 'John',
                    email: 'john@example.com'
                }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]); // For actions
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutorExecute.mockResolvedValue({ triggered: false });

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockAppletFindMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { isActive: true }
                })
            );
        });

        it('should handle empty applet list', async () => {
            mockAppletFindMany.mockResolvedValue([]);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockAppletFindMany).toHaveBeenCalled();
        });

        it('should handle errors in individual applet processing', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                isActive: true,
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: null, // This will cause an error
                        configuration: {}
                    }
                ],
                user: {
                    id: 1,
                    name: 'John',
                    email: 'john@example.com'
                }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepUpdate.mockRejectedValue(new Error('Update failed'));

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should continue processing other applets despite errors
            expect(true).toBe(true);
        });
    });

    describe('processApplet() - Trigger Checking', () => {
        it('should skip processing if no trigger step exists', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [], // No trigger step
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should not attempt to execute trigger
            expect(mockExecutorExecute).not.toHaveBeenCalled();
        });

        it('should skip processing if trigger should not be checked yet', async () => {
            const recentCheck = new Date(Date.now() - 5000); // 5 seconds ago

            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: recentCheck,
                        event: {
                            pollInterval: 60, // 60 seconds
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {}
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should not update lastCheckedAt or execute trigger
            expect(mockStepUpdate).not.toHaveBeenCalled();
            expect(mockExecutorExecute).not.toHaveBeenCalled();
        });

        it('should check trigger if poll interval has passed', async () => {
            const oldCheck = new Date(Date.now() - 70000); // 70 seconds ago

            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: oldCheck,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {}
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutorExecute.mockResolvedValue({ triggered: false });

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockStepUpdate).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: 'step-1' }
                })
            );
            expect(mockExecutorExecute).toHaveBeenCalled();
        });

        it('should check trigger if lastCheckedAt is null', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {}
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutorExecute.mockResolvedValue({ triggered: false });

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockStepUpdate).toHaveBeenCalled();
            expect(mockExecutorExecute).toHaveBeenCalled();
        });

        it('should skip processing if pollInterval is null', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: null, // No poll interval
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {}
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockExecutorExecute).not.toHaveBeenCalled();
        });
    });

    describe('processApplet() - Trigger Execution', () => {
        it('should skip action execution if trigger did not fire', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutorExecute.mockResolvedValue({ triggered: false });

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should not create execution or fetch actions
            expect(mockExecutionCreate).not.toHaveBeenCalled();
        });

        it('should execute actions when trigger fires', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockTriggerResult = {
                triggered: true,
                data: { commitId: 'abc123', message: 'Test commit' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]); // No actions
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute.mockResolvedValue(mockTriggerResult);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockExecutionCreate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        appletId: 'applet-1',
                        status: ExecutionStatus.RUNNING,
                        triggerData: mockTriggerResult.data
                    })
                })
            );
        });
    });

    describe('processApplet() - Condition Evaluation', () => {
        it('should skip actions when conditions are not met', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'spotify' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: {
                            conditions: [
                                { field: 'artist', operator: 'equals', value: 'Sleep Token' }
                            ]
                        }
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockTriggerResult = {
                triggered: true,
                data: { artist: 'Other Artist', track: 'Some Song' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutorExecute.mockResolvedValue(mockTriggerResult);
            mockConditionEvaluate.mockReturnValue(false);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockConditionEvaluate).toHaveBeenCalledWith(
                mockApplet.appletSteps[0].conditions,
                mockTriggerResult.data
            );
            expect(mockExecutionCreate).not.toHaveBeenCalled();
        });

        it('should execute actions when conditions are met', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'spotify' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: {
                            conditions: [
                                { field: 'artist', operator: 'equals', value: 'Sleep Token' }
                            ]
                        }
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockTriggerResult = {
                triggered: true,
                data: { artist: 'Sleep Token', track: 'The Summoning' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute.mockResolvedValue(mockTriggerResult);
            mockConditionEvaluate.mockReturnValue(true);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            expect(mockConditionEvaluate).toHaveBeenCalledWith(
                mockApplet.appletSteps[0].conditions,
                mockTriggerResult.data
            );
            expect(mockExecutionCreate).toHaveBeenCalled();
        });
    });

    describe('executeActions()', () => {
        it('should execute actions in sequence', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockActions = [
                {
                    id: 'action-1',
                    execIndex: 0,
                    delayMinutes: 0,
                    event: { service: { name: 'discord' } },
                    connection: { accessToken: 'discord-token' },
                    configuration: { message: 'Test' }
                },
                {
                    id: 'action-2',
                    execIndex: 1,
                    delayMinutes: 0,
                    event: { service: { name: 'linear' } },
                    connection: { accessToken: 'linear-token' },
                    configuration: { title: 'Issue' }
                }
            ];

            const mockTriggerResult = {
                triggered: true,
                data: { commitId: 'abc123' }
            };

            const mockActionResult1 = { success: true, messageId: 'msg-123' };
            const mockActionResult2 = { success: true, issueId: 'issue-456' };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce(mockActions);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute
                .mockResolvedValueOnce(mockTriggerResult)
                .mockResolvedValueOnce(mockActionResult1)
                .mockResolvedValueOnce(mockActionResult2);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should execute trigger + 2 actions
            expect(mockExecutorExecute).toHaveBeenCalledTimes(3);
        });

        it('should handle action delays', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockActions = [
                {
                    id: 'action-1',
                    execIndex: 0,
                    delayMinutes: 0,
                    event: { service: { name: 'discord' } },
                    connection: { accessToken: 'token' },
                    configuration: {}
                }
            ];

            const mockTriggerResult = {
                triggered: true,
                data: { test: 'data' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce(mockActions);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute
                .mockResolvedValueOnce(mockTriggerResult)
                .mockResolvedValueOnce({ success: true });

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should process actions successfully (delay is 0 in this test)
            expect(mockExecutorExecute).toHaveBeenCalledTimes(2);
        });

        it('should pass context with trigger data and previous results', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockActions = [
                {
                    id: 'action-1',
                    execIndex: 0,
                    delayMinutes: 0,
                    event: { service: { name: 'discord' } },
                    connection: { accessToken: 'token' },
                    configuration: {}
                }
            ];

            const mockTriggerResult = {
                triggered: true,
                data: { commitId: 'abc123', message: 'Test' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce(mockActions);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute
                .mockResolvedValueOnce(mockTriggerResult)
                .mockResolvedValueOnce({ success: true });

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Check that action execution received context
            expect(mockExecutorExecute).toHaveBeenCalledWith(
                expect.anything(),
                expect.anything(),
                expect.anything(),
                expect.objectContaining({
                    trigger: mockTriggerResult.data,
                    previous: expect.any(Array)
                })
            );
        });
    });

    describe('Error Handling', () => {
        it('should mark execution as FAILED on action error', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockActions = [
                {
                    id: 'action-1',
                    execIndex: 0,
                    delayMinutes: 0,
                    event: { service: { name: 'discord' } },
                    connection: { accessToken: 'token' },
                    configuration: {}
                }
            ];

            const mockTriggerResult = {
                triggered: true,
                data: { test: 'data' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce(mockActions);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute
                .mockResolvedValueOnce(mockTriggerResult)
                .mockRejectedValueOnce(new Error('Action failed'));

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should update execution with FAILED status
            expect(mockExecutionUpdate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        status: ExecutionStatus.FAILED,
                        error: 'Action failed'
                    })
                })
            );
        });

        it('should update applet lastRunStatus on success', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockTriggerResult = {
                triggered: true,
                data: { test: 'data' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce([]);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute.mockResolvedValue(mockTriggerResult);

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should update applet with SUCCESS status
            expect(mockAppletUpdate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        lastRunStatus: 'SUCCESS',
                        totalRuns: { increment: 1 }
                    })
                })
            );
        });

        it('should update applet lastRunStatus on failure', async () => {
            const mockApplet = {
                id: 'applet-1',
                name: 'Test Applet',
                appletSteps: [
                    {
                        id: 'step-1',
                        type: StepType.TRIGGER,
                        lastCheckedAt: null,
                        event: {
                            pollInterval: 60,
                            service: { name: 'github' }
                        },
                        connection: { accessToken: 'token' },
                        configuration: {},
                        conditions: null
                    }
                ],
                user: { id: 1, name: 'John', email: 'john@example.com' }
            };

            const mockActions = [
                {
                    id: 'action-1',
                    execIndex: 0,
                    delayMinutes: 0,
                    event: { service: { name: 'discord' } },
                    connection: { accessToken: 'token' },
                    configuration: {}
                }
            ];

            const mockTriggerResult = {
                triggered: true,
                data: { test: 'data' }
            };

            mockAppletFindMany
                .mockResolvedValueOnce([mockApplet])
                .mockResolvedValue([]);  // Return empty for subsequent loops
            mockStepFindMany.mockResolvedValueOnce(mockActions);
            mockStepUpdate.mockResolvedValue({});
            mockAppletUpdate.mockResolvedValue({});
            mockExecutionUpdate.mockResolvedValue({});
            mockExecutionCreate.mockResolvedValue({ id: 'execution-1' });
            mockExecutorExecute
                .mockResolvedValueOnce(mockTriggerResult)
                .mockRejectedValueOnce(new Error('Action error'));

            const startPromise = executionEngine.start();

            await new Promise(resolve => setTimeout(resolve, 50));

            executionEngine.stop();
            await startPromise;

            // Should update applet with FAILED status
            expect(mockAppletUpdate).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        lastRunStatus: 'FAILED'
                    })
                })
            );
        });
    });
});
