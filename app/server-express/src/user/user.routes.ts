import { Router } from "express";
import { UserController } from "./user.controller";
import { authMiddleware } from "../middleware/auth.middleware"; // Assurez-vous que le chemin est correct

const UserRouter = Router();

UserRouter.post("/user/create", UserController.createUser);
UserRouter.get("/user/all", UserController.getAllUsers);
UserRouter.get("/user/:id", UserController.getUserById);
UserRouter.post("/user/:id/update", authMiddleware, UserController.updateUser);
UserRouter.delete("/user/:id/delete", authMiddleware, UserController.deleteUser);

export default UserRouter;