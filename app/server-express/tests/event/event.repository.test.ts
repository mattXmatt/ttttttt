import { EventType as PrismaEventType } from '@prisma/client';

// Mock PrismaClient
const mockPrismaEvent = {
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
};

jest.mock('@prisma/client', () => {
    const actual = jest.requireActual('@prisma/client');
    return {
        ...actual,
        PrismaClient: jest.fn().mockImplementation(() => ({
            event: mockPrismaEvent,
        })),
    };
});

import { EventRepository } from '../../src/event/event.repository';
import { CreateEventDto, UpdateEventDto, EventType } from '../../src/event/event.interface';

describe('EventRepository', () => {
    let eventRepository: EventRepository;

    const mockEvent = {
        id: 'event-1',
        serviceId: 'service-1',
        name: 'new_push',
        displayName: 'New Push',
        description: 'Triggered on new push',
        type: PrismaEventType.TRIGGER,
        parametersSchema: { repo: 'string' },
        pollInterval: 60,
        isActive: true,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
    };

    const mockEventWithService = {
        ...mockEvent,
        service: {
            id: 'service-1',
            name: 'github',
            displayName: 'GitHub',
        },
    };

    beforeEach(() => {
        jest.clearAllMocks();
        eventRepository = new EventRepository();
    });

    describe('createEvent', () => {
        it('should create event with all fields', async () => {
            const createData: CreateEventDto = {
                serviceId: 'service-1',
                name: 'new_push',
                displayName: 'New Push',
                description: 'Triggered on new push',
                type: EventType.TRIGGER,
                parametersSchema: { repo: 'string' },
                pollInterval: 60,
                isActive: true,
            };

            mockPrismaEvent.create.mockResolvedValue(mockEvent);

            const result = await eventRepository.createEvent(createData);

            expect(mockPrismaEvent.create).toHaveBeenCalledWith({
                data: {
                    serviceId: 'service-1',
                    name: 'new_push',
                    displayName: 'New Push',
                    description: 'Triggered on new push',
                    type: PrismaEventType.TRIGGER,
                    parametersSchema: { repo: 'string' },
                    pollInterval: 60,
                    isActive: true,
                },
            });
            expect(result.id).toBe('event-1');
            expect(result.type).toBe(EventType.TRIGGER);
        });

        it('should create event with minimal fields', async () => {
            const createData: CreateEventDto = {
                serviceId: 'service-1',
                name: 'simple_event',
                displayName: 'Simple Event',
                type: EventType.ACTION,
            };

            const simpleEvent = {
                ...mockEvent,
                name: 'simple_event',
                displayName: 'Simple Event',
                description: null,
                pollInterval: null,
                parametersSchema: undefined,
            };

            mockPrismaEvent.create.mockResolvedValue(simpleEvent);

            const result = await eventRepository.createEvent(createData);

            expect(mockPrismaEvent.create).toHaveBeenCalledWith({
                data: {
                    serviceId: 'service-1',
                    name: 'simple_event',
                    displayName: 'Simple Event',
                    description: null,
                    type: PrismaEventType.ACTION,
                    parametersSchema: undefined,
                    pollInterval: null,
                    isActive: true,
                },
            });
        });

        it('should default isActive to true if not provided', async () => {
            const createData: CreateEventDto = {
                serviceId: 'service-1',
                name: 'event',
                displayName: 'Event',
                type: EventType.TRIGGER,
            };

            mockPrismaEvent.create.mockResolvedValue(mockEvent);

            await eventRepository.createEvent(createData);

            expect(mockPrismaEvent.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        isActive: true,
                    }),
                })
            );
        });
    });

    describe('updateEvent', () => {
        it('should update event with all fields', async () => {
            const updateData: UpdateEventDto = {
                name: 'updated_push',
                displayName: 'Updated Push',
                description: 'Updated description',
                type: EventType.TRIGGER,
                parametersSchema: { newField: 'string' },
                pollInterval: 120,
                isActive: false,
            };

            const updatedEvent = { ...mockEvent, ...updateData };
            mockPrismaEvent.update.mockResolvedValue(updatedEvent);

            const result = await eventRepository.updateEvent('event-1', updateData);

            expect(mockPrismaEvent.update).toHaveBeenCalledWith({
                where: { id: 'event-1' },
                data: {
                    name: 'updated_push',
                    displayName: 'Updated Push',
                    description: 'Updated description',
                    type: PrismaEventType.TRIGGER,
                    parametersSchema: { newField: 'string' },
                    pollInterval: 120,
                    isActive: false,
                },
            });
            expect(result.name).toBe('updated_push');
        });

        it('should update event with partial fields', async () => {
            const updateData: UpdateEventDto = {
                displayName: 'New Display Name',
            };

            mockPrismaEvent.update.mockResolvedValue({ ...mockEvent, displayName: 'New Display Name' });

            await eventRepository.updateEvent('event-1', updateData);

            expect(mockPrismaEvent.update).toHaveBeenCalledWith({
                where: { id: 'event-1' },
                data: expect.objectContaining({
                    displayName: 'New Display Name',
                }),
            });
        });
    });

    describe('deleteEvent', () => {
        it('should delete event by id', async () => {
            mockPrismaEvent.delete.mockResolvedValue(mockEvent);

            const result = await eventRepository.deleteEvent('event-1');

            expect(mockPrismaEvent.delete).toHaveBeenCalledWith({
                where: { id: 'event-1' },
            });
            expect(result.id).toBe('event-1');
        });
    });

    describe('getEventById', () => {
        it('should return event with service', async () => {
            mockPrismaEvent.findUnique.mockResolvedValue(mockEventWithService);

            const result = await eventRepository.getEventById('event-1');

            expect(mockPrismaEvent.findUnique).toHaveBeenCalledWith({
                where: { id: 'event-1' },
                include: { service: true },
            });
            expect(result).toBeDefined();
            expect(result?.id).toBe('event-1');
        });

        it('should return null if event not found', async () => {
            mockPrismaEvent.findUnique.mockResolvedValue(null);

            const result = await eventRepository.getEventById('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('getAllEvents', () => {
        it('should return all events', async () => {
            const mockEvents = [
                mockEvent,
                { ...mockEvent, id: 'event-2', type: PrismaEventType.ACTION },
            ];

            mockPrismaEvent.findMany.mockResolvedValue(mockEvents);

            const result = await eventRepository.getAllEvents();

            expect(mockPrismaEvent.findMany).toHaveBeenCalled();
            expect(result).toHaveLength(2);
        });

        it('should return empty array when no events exist', async () => {
            mockPrismaEvent.findMany.mockResolvedValue([]);

            const result = await eventRepository.getAllEvents();

            expect(result).toEqual([]);
        });
    });

    describe('getEventsByService', () => {
        it('should return events for specific service', async () => {
            const serviceEvents = [
                mockEvent,
                { ...mockEvent, id: 'event-2' },
            ];

            mockPrismaEvent.findMany.mockResolvedValue(serviceEvents);

            const result = await eventRepository.getEventsByService('service-1');

            expect(mockPrismaEvent.findMany).toHaveBeenCalledWith({
                where: { serviceId: 'service-1' },
            });
            expect(result).toHaveLength(2);
        });
    });

    describe('getActiveEvents', () => {
        it('should return only active events', async () => {
            const activeEvents = [mockEvent];

            mockPrismaEvent.findMany.mockResolvedValue(activeEvents);

            const result = await eventRepository.getActiveEvents();

            expect(mockPrismaEvent.findMany).toHaveBeenCalledWith({
                where: { isActive: true },
            });
            expect(result).toHaveLength(1);
        });
    });

    describe('getAllEventTriggers', () => {
        it('should return all trigger events with service', async () => {
            const triggers = [mockEventWithService];

            mockPrismaEvent.findMany.mockResolvedValue(triggers);

            const result = await eventRepository.getAllEventTriggers();

            expect(mockPrismaEvent.findMany).toHaveBeenCalledWith({
                where: { type: PrismaEventType.TRIGGER },
                include: { service: true },
            });
            expect(result).toHaveLength(1);
        });
    });

    describe('getAllEventAction', () => {
        it('should return all action events with service', async () => {
            const actions = [
                { ...mockEventWithService, type: PrismaEventType.ACTION },
            ];

            mockPrismaEvent.findMany.mockResolvedValue(actions);

            const result = await eventRepository.getAllEventAction();

            expect(mockPrismaEvent.findMany).toHaveBeenCalledWith({
                where: { type: PrismaEventType.ACTION },
                include: { service: true },
            });
            expect(result).toHaveLength(1);
        });
    });

    describe('getEventTriggerById', () => {
        it('should return trigger event by id', async () => {
            mockPrismaEvent.findFirst.mockResolvedValue(mockEventWithService);

            const result = await eventRepository.getEventTriggerById('event-1');

            expect(mockPrismaEvent.findFirst).toHaveBeenCalledWith({
                where: { id: 'event-1', type: PrismaEventType.TRIGGER },
                include: { service: true },
            });
            expect(result).toBeDefined();
            expect(result?.id).toBe('event-1');
        });

        it('should return null if trigger not found', async () => {
            mockPrismaEvent.findFirst.mockResolvedValue(null);

            const result = await eventRepository.getEventTriggerById('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('getEventActionById', () => {
        it('should return action event by id', async () => {
            const actionEvent = { ...mockEventWithService, type: PrismaEventType.ACTION };
            mockPrismaEvent.findFirst.mockResolvedValue(actionEvent);

            const result = await eventRepository.getEventActionById('event-1');

            expect(mockPrismaEvent.findFirst).toHaveBeenCalledWith({
                where: { id: 'event-1', type: PrismaEventType.ACTION },
                include: { service: true },
            });
            expect(result).toBeDefined();
        });

        it('should return null if action not found', async () => {
            mockPrismaEvent.findFirst.mockResolvedValue(null);

            const result = await eventRepository.getEventActionById('nonexistent');

            expect(result).toBeNull();
        });
    });

    describe('getTriggersByService', () => {
        it('should return triggers for specific service', async () => {
            const triggers = [mockEvent];

            mockPrismaEvent.findMany.mockResolvedValue(triggers);

            const result = await eventRepository.getTriggersByService('service-1');

            expect(mockPrismaEvent.findMany).toHaveBeenCalledWith({
                where: { serviceId: 'service-1', type: PrismaEventType.TRIGGER },
            });
            expect(result).toHaveLength(1);
        });
    });

    describe('getActionByService', () => {
        it('should return actions for specific service', async () => {
            const actions = [
                { ...mockEvent, type: PrismaEventType.ACTION },
            ];

            mockPrismaEvent.findMany.mockResolvedValue(actions);

            const result = await eventRepository.getActionByService('service-1');

            expect(mockPrismaEvent.findMany).toHaveBeenCalledWith({
                where: { serviceId: 'service-1', type: PrismaEventType.ACTION },
            });
            expect(result).toHaveLength(1);
        });
    });

    describe('error handling', () => {
        it('should handle create errors', async () => {
            const createData: CreateEventDto = {
                serviceId: 'service-1',
                name: 'event',
                displayName: 'Event',
                type: EventType.TRIGGER,
            };

            mockPrismaEvent.create.mockRejectedValue(new Error('Create failed'));

            await expect(eventRepository.createEvent(createData)).rejects.toThrow('Create failed');
        });

        it('should handle update errors', async () => {
            const updateData: UpdateEventDto = { displayName: 'New Name' };

            mockPrismaEvent.update.mockRejectedValue(new Error('Update failed'));

            await expect(eventRepository.updateEvent('event-1', updateData)).rejects.toThrow('Update failed');
        });

        it('should handle delete errors', async () => {
            mockPrismaEvent.delete.mockRejectedValue(new Error('Delete failed'));

            await expect(eventRepository.deleteEvent('event-1')).rejects.toThrow('Delete failed');
        });

        it('should handle findMany errors', async () => {
            mockPrismaEvent.findMany.mockRejectedValue(new Error('Query failed'));

            await expect(eventRepository.getAllEvents()).rejects.toThrow('Query failed');
        });
    });
});
