import jwt, { Secret, SignOptions } from "jsonwebtoken";
import 'dotenv/config';
import { Request, Response } from "express";
import { BasicAuthService } from "../services/basic-auth.service";
import { SessionUtils } from "../utils/session.utils";
import { RegisterRequest, LoginRequest } from "../interfaces/auth.interfaces";
import {UserService} from "../../user/user.service";

if (!process.env.JWT_SECRET) {
    console.error("FATAL ERROR: JWT_SECRET is not defined. Exiting.");
    process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;

const userService = new UserService();

export class AuthController {
    static async register(req: Request, res: Response) {
        const data: RegisterRequest = req.body;
                console.log(req.body)

        console.log(data)
        if (!data.email || !data.password || !data.firstName || !data.lastName) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const result = await BasicAuthService.register(data);
        if (!result.success) {
            return res.status(400).json({ error: result.message || "Registration failed" });
        }
        const userId = result.user?.id;
        if (typeof userId !== "string") {
            return res.status(500).json({ error: "Internal server error: User ID not found after registration." });
        }
        const token = await SessionUtils.create(userId);
        res.cookie("sessionToken", token, { httpOnly: true, secure: true, partitioned: true, sameSite: 'none' });
        result.sessionToken = token;
        return res.status(201).json(result);
    }

    static async login(req: Request, res: Response) {
        const data: LoginRequest = req.body;

        if (!data.email || !data.password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        const result = await BasicAuthService.login(data);
        if (!result.success) {
            return res.status(401).json({ error: result.message || "Login failed" });
        }
        const userId = result.user?.id;
        if (typeof userId !== "string") {
            return res.status(500).json({ error: "Internal server error: User ID not found after registration." });
        }
        const token = await SessionUtils.create(userId);

        res.cookie("sessionToken", token, { httpOnly: true, secure: true, partitioned: true, sameSite: 'none', });
        result.sessionToken = token;
        return res.json(result);
    }

    static async me(req: Request, res: Response) {
        const user = res.locals.user as { id: string };
        const result = await userService.getUserById(user.id);
        if (!result.success) {
            return res.status(401).json({ error: result.message || "Invalid session" });
        }

        return res.json(result);
    }

    static async logout(req: Request, res: Response) {
        const token = req.cookies.sessionToken;

        if (!token) {
            return res.status(401).json({ error: "No session token provided" });
        }
        res.clearCookie('sessionToken');
        const success = await BasicAuthService.logout(token);
        console.log("delete status: ", success);
        return res.json({ success });
    }
}
