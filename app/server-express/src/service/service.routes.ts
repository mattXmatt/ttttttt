import { Router } from "express";
import * as ServiceController from './service.controller'
import { authMiddleware } from "../middleware/auth.middleware";

const ServiceRouter = Router();

ServiceRouter.post('/service/create', authMiddleware, ServiceController.createServiceController);
ServiceRouter.get('/service/all', ServiceController.getServicesController);
ServiceRouter.get('/service/:id', ServiceController.getServiceByIdController);
ServiceRouter.get('/service/name/:name', ServiceController.getServiceByNameController);
ServiceRouter.delete('/service/:id/delete', authMiddleware, ServiceController.deleteServiceController);
ServiceRouter.post('/service/:id/update', authMiddleware, ServiceController.updateServiceController);

export default ServiceRouter