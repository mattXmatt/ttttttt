import {EventController} from "./event.controller";
import {Router} from "express";

const EventRouter = Router();

EventRouter.post("/event/create", EventController.createEvent);
EventRouter.get("/event/all", EventController.getEvents);
EventRouter.get("/event/:id", EventController.getEventById);
EventRouter.post("/event/:id/update", EventController.updateEvent);
EventRouter.delete("/event/:id/delete", EventController.deleteEvent);
EventRouter.get("/event/service/:serviceId", EventController.getEventsByService);
EventRouter.get("/event/active", EventController.getActiveEvents);

export default EventRouter;