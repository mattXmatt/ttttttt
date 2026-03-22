import { Request, Response } from "express";
import { EventService } from "./event.service";
import { CreateEventDto, UpdateEventDto, ResponseEvent } from "./event.interface";

const eventService = new EventService();

class EventController {

    static async createEvent(req: Request<{}, {}, CreateEventDto>, res: Response) {
        try {
            const data: CreateEventDto = req.body;
            const event: ResponseEvent = await eventService.createEvent(data);

            if (event.success) {
                return res.status(201).json(event);
            }
            return res.status(400).json(event);
        } catch (error: any) {
            console.error("Error on create event controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }

    static async updateEvent(req: Request<{ id: string }, {}, UpdateEventDto>, res: Response) {
        try {
            const id: string = req.params.id;
            const data: UpdateEventDto = req.body;

            const response: ResponseEvent = await eventService.updateEvent(id, data);

            if (!response.success) {
                if (response.message === "Event not found.") {
                    return res.status(404).json(response);
                }
                return res.status(400).json(response);
            }

            return res.status(200).json(response);
        } catch (error: any) {
            console.error("Error on update event controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }

    static async getEventById(req: Request<{ id: string }>, res: Response) {
        try {
            const id: string = req.params.id;
            const response: ResponseEvent = await eventService.getEventById(id);

            if (!response.success) {
                return res.status(404).json(response);
            }
            res.status(200).json(response);
        } catch (error: any) {
            console.error("Error on get event by id controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }

    static async getEvents(req: Request, res: Response) {
        try {
            const response: ResponseEvent = await eventService.getAllEvents();

            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error: any) {
            console.error("Error on get events controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }

    static async deleteEvent(req: Request<{ id: string }>, res: Response) {
        try {
            const id: string = req.params.id;

            const response: ResponseEvent = await eventService.deleteEvent(id);

            if (!response.success) {
                if (response.message === "Event not found.") {
                    return res.status(404).json(response);
                }
                return res.status(400).json(response);
            }

            return res.status(200).json(response);
        } catch (error: any) {
            console.error("Error on delete event controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }

    static async getEventsByService(req: Request<{ serviceId: string }>, res: Response) {
        try {
            const serviceId: string = req.params.serviceId;
            const response: ResponseEvent = await eventService.getEventsByService(serviceId);

            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error: any) {
            console.error("Error on get events by service controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }

    static async getActiveEvents(req: Request, res: Response) {
        try {
            const response: ResponseEvent = await eventService.getActiveEvents();

            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error: any) {
            console.error("Error on get active events controller:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    }
}

export { EventController };
