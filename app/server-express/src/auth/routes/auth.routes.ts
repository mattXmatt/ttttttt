import { Router } from "express";
import { AuthController } from "../controllers/basic-auth.controller";
import {authMiddleware} from "../../middleware/auth.middleware";

const AuthRouter = Router();

AuthRouter.post("/register", AuthController.register);
AuthRouter.post("/login", AuthController.login);
AuthRouter.get("/me", authMiddleware,AuthController.me);
AuthRouter.post("/logout", AuthController.logout);

export default AuthRouter;