import { Router } from "express";
import { ProviderController } from "./provider.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const ProviderRouter = Router();

ProviderRouter.post("/provider/create", ProviderController.createProvider);
ProviderRouter.get("/provider/all", ProviderController.getAllProviders);
ProviderRouter.get("/provider/:id", ProviderController.getProviderById);
ProviderRouter.get("/provider/name/:name", ProviderController.getProviderByName);
ProviderRouter.post("/provider/:id/update", ProviderController.updateProvider);
ProviderRouter.delete("/provider/:id/delete", ProviderController.deleteProvider);

export default ProviderRouter;
