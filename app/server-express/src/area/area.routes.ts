import express from "express";
import { AreaController } from "./area.controller";
import { receiveWebhook } from "../webhook/webhook-receiver.service";

const areaRoute = express.Router();
const controller = new AreaController();

areaRoute.get("/providers", controller.getProviders);
areaRoute.get("/services", controller.getServices);
areaRoute.get("/services/:providerId", controller.getServicesByProvider);
areaRoute.get("/triggers/:serviceId", controller.getTriggers);
areaRoute.get("/actions/:serviceId", controller.getActions);


areaRoute.post("/connect", controller.connectService);
areaRoute.get("/callback/:provider", controller.serviceCallback);
areaRoute.get("/connections", controller.getUserConnections);
areaRoute.delete("/connections/:connectionId", controller.disconnectService);
areaRoute.get("/connection-mappings", controller.getUserConnectionMappings);
areaRoute.get("/required-connections/:appletId", controller.getRequiredConnectionsForApplet);

areaRoute.get("/prebuilt", controller.getPrebuiltApplets);
areaRoute.get("/prebuilt/category/:category", controller.getPrebuiltAppletsByCategory);
areaRoute.get("/prebuilt/:appletId", controller.getPrebuiltApplet);


areaRoute.post("/applets", controller.createApplet);
areaRoute.post("/applets/from-prebuilt", controller.createAppletFromPrebuilt);
areaRoute.get("/applets", controller.getUserApplets);
areaRoute.patch("/applets/:appletId/toggle", controller.toggleApplet);
areaRoute.patch("/applets/:appletId/public", controller.toggleAppletPublic);
areaRoute.delete("/applets/:appletId", controller.deleteApplet);

// Webhook receiver
areaRoute.post("/webhooks/:service/:event", receiveWebhook);

export default areaRoute;