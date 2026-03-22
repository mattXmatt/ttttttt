import { StepType as PrismaStepType } from "@prisma/client";
import { EventDto, CreateEventDto, UpdateEventDto, EventType } from "./event.interface";
import { prisma } from "../config/prisma";

function mapEventType(type: PrismaStepType): EventType {
    return type as unknown as EventType;
}

function mapEvent(event: any): EventDto {
    return {
    id: event.id,
    serviceId: event.serviceId,
    name: event.name,
    displayName: event.displayName,
    description: event.description,
    type: event.type,
    parametersSchema: event.parametersSchema,
    pollInterval: event.pollInterval,
    isActive: event.isActive,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt
  };
}

export class EventRepository {
    async createEvent(data: CreateEventDto): Promise<EventDto> {
        const newEvent = await prisma.event.create({
            data: {
                name: data.name,
                description: data.description,
                type: data.type.toUpperCase() as PrismaStepType,
                serviceId: data.serviceId,
                parametersSchema: data.parametersSchema ?? undefined
            }
        });
        return mapEvent(newEvent);
    }

    async updateEvent(id: string, data: UpdateEventDto): Promise<EventDto> {
        const updatedEvent = await prisma.event.update({
            where: { id },
            data: {
                name: data.name,
                description: data.description,
                type: data.type ? (data.type.toUpperCase() as PrismaStepType) : undefined,
                parametersSchema: data.parametersSchema ?? undefined
            }
        });
        return mapEvent(updatedEvent);
    }

    async deleteEvent(id: string): Promise<EventDto> {
        const deletedEvent = await prisma.event.delete({
            where: { id }
        });
        return mapEvent(deletedEvent);
    }

    async getEventById(id: string): Promise<EventDto | null> {
        const event = await prisma.event.findUnique({
            where: { id }
        });
        return event ? mapEvent(event) : null;
    }

    async getAllEvents(): Promise<EventDto[]> {
        const events = await prisma.event.findMany();
        return events.map(mapEvent);
    }

    async getEventsByService(serviceId: string): Promise<EventDto[]> {
        const events = await prisma.event.findMany({
            where: { serviceId }
        });
        return events.map(mapEvent);
    }

    async getActiveEvents(): Promise<EventDto[]> {
        const events = await prisma.event.findMany({
            where: {
                service: {
                    provider: {
                        isActive: true
                    }
                }
            },
            include: { service: { include: { provider: true } } }
        });
        return events.map(mapEvent);
    }

    async getAllEventTriggers(): Promise<EventDto[]> {
        const events = await prisma.event.findMany({
            where: { type: PrismaStepType.TRIGGER },
            include: { service: true }
        });
        return events.map(mapEvent);
    }

    async getAllEventAction(): Promise<EventDto[]> {
        const events = await prisma.event.findMany({
            where: { type: PrismaStepType.ACTION },
            include: { service: true }
        });
        return events.map(mapEvent);
    }

    async getEventTriggerById(id: string): Promise<EventDto | null> {
        const event = await prisma.event.findFirst({
            where: { id, type: PrismaStepType.TRIGGER },
            include: { service: true }
        });
        return event ? mapEvent(event) : null;
    }

    async getEventActionById(id: string): Promise<EventDto | null> {
        const event = await prisma.event.findFirst({
            where: { id, type: PrismaStepType.ACTION },
            include: { service: true }
        });
        return event ? mapEvent(event) : null;
    }

    async getTriggersByService(serviceId: string): Promise<EventDto[]> {
        const events = await prisma.event.findMany({
            where: { serviceId, type: PrismaStepType.TRIGGER },
        });
        return events.map(mapEvent);
    }

    async getActionByService(serviceId: string): Promise<EventDto[]> {
        const events = await prisma.event.findMany({
            where: { serviceId, type: PrismaStepType.ACTION },
        });
        return events.map(mapEvent);
    }
}
