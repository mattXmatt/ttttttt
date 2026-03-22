import { EventRepository } from "./event.repository";
import { EventDto, CreateEventDto, UpdateEventDto, ResponseEvent } from "./event.interface";

export class EventService {

    private eventRepository: EventRepository;

    constructor() {
        this.eventRepository = new EventRepository();
    }

    async createEvent(data: CreateEventDto): Promise<ResponseEvent> {
        try {
            const newEvent: EventDto = await this.eventRepository.createEvent(data);
            return { success: true, result: newEvent };
        } catch (error: any) {
            console.error("Error on create event service:", error);
            return {success: false, message: "Failed to create event"};
        }
    }

    async updateEvent(id: string, data: UpdateEventDto): Promise<ResponseEvent> {
        try {
            const eventToUpdate: EventDto | null = await this.eventRepository.getEventById(id);
            if (!eventToUpdate) {
                return { success: false, message: "Event not found." };
            }
            const updatedEvent: EventDto = await this.eventRepository.updateEvent(id, data);
            return { success: true, result: updatedEvent };
        } catch (error: any) {
            console.error("Error on update event service:", error);
            return { success: false, message: "Failed to update event" };
        }
    }

    async deleteEvent(id: string): Promise<ResponseEvent> {
        try {
            const existingEvent: EventDto | null = await this.eventRepository.getEventById(id);
            if (!existingEvent) {
                return { success: false, message: "Event not found." };
            }
            const deletedEvent = await this.eventRepository.deleteEvent(id);
            return { success: true, result: deletedEvent };
        } catch (error: any) {
            console.error("Error on delete event service:", error);
            return { success: false, message: "Failed to delete event" };
        }
    }

    async getEventById(id: string): Promise<ResponseEvent> {
        try {
            const event: EventDto | null = await this.eventRepository.getEventById(id);
            if (!event) {
                return { success: false, message: "Event not found." };
            }
            return { success: true, result: event };
        } catch (error: any) {
            console.error("Error on get event by id service:", error);
            return { success: false, message: "Failed to get event" };
        }
    }

    async getAllEvents(): Promise<ResponseEvent> {
        try {
            const events: EventDto[] = await this.eventRepository.getAllEvents();
            return { success: true, result: events ?? [] };
        } catch (error: any) {
            console.error("Error on get all events service:", error);
            return { success: false, message: "Failed to get all events" };
        }
    }

    async getEventsByService(serviceId: string): Promise<ResponseEvent> {
        try {
            const events: EventDto[] = await this.eventRepository.getEventsByService(serviceId);
            return { success: true, result: events ?? [] };
        } catch (error: any) {
            console.error("Error on get events by service service:", error);
            return { success: false, message: "Failed to get events by service" };
        }
    }


    async getActiveEvents(): Promise<ResponseEvent> {
        try {
            const events: EventDto[] = await this.eventRepository.getActiveEvents();
            return { success: true, result: events ?? [] };
        } catch (error: any) {
            console.error("Error on get active events service:", error);
            return { success: false, message: "Failed to get active events" };
        }
    }

    async getAllEventTriggers(): Promise<ResponseEvent> {
        try {
            const events: EventDto[] = await this.eventRepository.getAllEventTriggers();
            return { success: true, result: events ?? [] };
        } catch (error: any) {
            console.error("Error on get triggers events service:", error);
            return { success: false, message: "Failed to get triggers events" };
        }
    }

    async getAllEventAction(): Promise<ResponseEvent> {
        try {
            const events: EventDto[] = await this.eventRepository.getAllEventAction();
            return { success: true, result: events ?? [] };
        } catch (error: any) {
            console.error("Error on get action events service:", error);
            return { success: false, message: "Failed to get action events" };
        }
    }

    async getEventTriggersById(id: string): Promise<ResponseEvent> {
        try {
            const event: EventDto | null = await this.eventRepository.getEventTriggerById(id);
            if (!event) {
                return { success: false, message: "Event not found." };
            }
            return { success: true, result: event };
        } catch (error: any) {
            console.error("Error on get event by id service:", error);
            return { success: false, message: "Failed to get event" };
        }
    }

    async getEventActionById(id: string): Promise<ResponseEvent> {
        try {
            const event: EventDto | null = await this.eventRepository.getEventActionById(id);
            if (!event) {
                return { success: false, message: "Event not found." };
            }
            return { success: true, result: event };
        } catch (error: any) {
            console.error("Error on get event by id service:", error);
            return { success: false, message: "Failed to get event" };
        }
    }

    async getTriggersByService(serviceId: string): Promise<ResponseEvent> {
        try {
            const triggers: EventDto[] = await this.eventRepository.getTriggersByService(serviceId);
            return { success: true, result: triggers };
        } catch (error: any) {
            console.error("Error on get triggers by service:", error);
            return { success: false, message: "Failed to get triggers by service" };
        }
    }

    async getActionsByService(serviceId: string): Promise<ResponseEvent> {
        try {
            const actions: EventDto[] = await this.eventRepository.getActionByService(serviceId);
            return { success: true, result: actions };
        } catch (error: any) {
            console.error("Error on get actions by service:", error);
            return { success: false, message: "Failed to get actions by service" };
        }
    }
}
