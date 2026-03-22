import { Router } from "express";
import { AppletController } from "./applet.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const AppletRouter = Router();

AppletRouter.get("/applet/user", authMiddleware, AppletController.getAppletsByUserId);
AppletRouter.post("/applet/create", authMiddleware, AppletController.createApplet);
AppletRouter.get("/applet/all", AppletController.getApplets);
AppletRouter.get("/applet/:id", AppletController.getAppletById);
AppletRouter.post("/applet/:id/update", authMiddleware, AppletController.updateApplet);
AppletRouter.delete("/applet/:id/delete", authMiddleware, AppletController.deleteApplet);
AppletRouter.get("/applet/service/:serviceId", AppletController.getAppletsByService);



export default AppletRouter;
