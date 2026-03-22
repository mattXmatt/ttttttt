import express from "express";
import { OauthController } from "../controllers/oauth.controller";
import {authMiddleware} from "../../middleware/auth.middleware";

const OauthRouter = express.Router();

OauthRouter.post("/auth/oauth/login", OauthController.authLoginHandler);
OauthRouter.get("/auth/:provider/callback", OauthController.oauthCallbackHandler);
OauthRouter.post("/auth/set-token", OauthController.setTokenFromOAuth);
OauthRouter.get("/auth/me/connection", authMiddleware, OauthController.getOauthConnectionfromUser);

export default OauthRouter;
