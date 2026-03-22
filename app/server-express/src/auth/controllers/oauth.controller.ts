import { Request, Response } from "express";
import { OAuthService } from "../services/oauth.service";
import { AuthResponse, OAuthLoginRequest } from "../interfaces/auth.interfaces";
import jwt from "jsonwebtoken";
import { env } from "../../env";
import { SessionUtils } from "../utils/session.utils";

if (!process.env.JWT_SECRET) {
    console.error("FATAL ERROR: JWT_SECRET is not defined. Exiting.");
    process.exit(1);
}
const JWT_SECRET = process.env.JWT_SECRET;

const oauthService = new OAuthService();

export class OauthController {

/**
 * POST /auth/oauth/login
 */
    static async authLoginHandler(req: Request<{}, {}, OAuthLoginRequest>, res: Response) {
        const {provider, redirectUrl} = req.body;
        console.log("Provider ID from body: ", provider);

        let userId: string | undefined = undefined;
        let token: string | null = null;
        const header = req.headers.authorization;

        if (header && header.startsWith('Bearer ')) {
            token = header.split('Bearer ')[1];
        } else if (req.cookies && req.cookies.sessionToken) {
            token = req.cookies.sessionToken;
        }

        if (token) {
            try {
                const session = await SessionUtils.validate(token);
                if (session) {
                    userId = session.userId;
                    console.log(`[Oauth] User detected for linking: ${userId}`);
                }
            } catch (err) {
                console.log("[Oauth] Token invalid or expired, proceeding as guest login.");
            }
        }

        try {
            const authUrl = await oauthService.generateAuthUrl(provider, redirectUrl, userId);
            res.json({success: true, authUrl});
        } catch (error: any) {
            res.status(400).json({
                success: false,
                message: error instanceof Error ? error.message : "Failed to initiate OAuth login"
            });
        }
    };

/**
 * GET /auth/:provider/callback
*/
    static async oauthCallbackHandler(req: Request, res: Response) {
        const { provider } = req.params;
        const { code, state, error } = req.query as { code?: string; state?: string; error?: string };

        let userId: string | undefined = undefined;
        const sessionToken = req.cookies.sessionToken;

        if (sessionToken) {
            try {
            const session = await SessionUtils.validate(sessionToken);
            if (session) {
                userId = session.userId;
                console.log("Existing session found for user ID:", userId);
            }
            } catch (err) {
            console.log("Invalid or expired session token, proceeding without session.");
            }
        }

        try {
            if (error) {
            throw new Error(`OAuth authorization denied: ${error}`);
            }

            if (!code || !state) {
            throw new Error("Missing required OAuth parameters");
            }
            console.log("after\n")

            const result: AuthResponse = await oauthService.handleCallback(
                provider,
                code,
                state,
                userId
            );
            console.log("before\n")
            // Use redirectUrl from state if provided (for mobile deep links), otherwise use FRONTEND_URL
            const baseUrl = result.redirectUrl || env.FRONTEND_URL;
            const isMobile = result.redirectUrl?.startsWith('area://');
            console.log("resullet",result.redirectUrl);
            if (result.message?.includes("Successfully linked") || result.message?.includes("already linked")) {
                if (isMobile) {
                    return res.redirect(`${baseUrl}?message=${encodeURIComponent(result.message)}`);
                }
                return res.redirect(`${env.FRONTEND_URL}/ServiceConnected?message=${encodeURIComponent(result.message)}`);
            }

            const token = await SessionUtils.create(result.user!.id);
            if (isMobile) {
                return res.redirect(`${baseUrl}?token=${token}`);
            }
            return res.redirect(`${env.FRONTEND_URL}/auth/callback?token=${token}`);


        } catch (err: any) {
            const errorMessage = err instanceof Error ? err.message : "OAuth callback failed";
            const baseUrl = env.FRONTEND_URL; // On error, fallback to frontend
            return res.redirect(`${baseUrl}/auth/callback?error=${encodeURIComponent(errorMessage)}`);
        }
    };

    static async oauthMobileExchangeHandler(req: Request, res: Response) {
        // 'provider' comes from body, as req.params is not used here
        const { provider, code, state } = req.body;

        // Get user ID if valid JWT is provided (for account linking)
        // Assumes middleware already populated res.locals.user if token is present
        const userId: string | undefined = res.locals.user?.id;
        if (userId) {
            console.log(`Existing session found for user ID : ${userId} (mobile)`);
        }

        try {
            if (!provider || !code || !state) {
                throw new Error("Required OAuth parameters missing (provider, code, state)");
            }

            // Reuses the same service logic as web callback
            const result: AuthResponse = await oauthService.handleCallback(provider, code, state, userId);

            if (!result.success) {
                throw new Error(result.message || "OAuth authentication failed");
            }

            // Handles successful account linking
            if (result.message?.includes("Successfully linked")) {
                return res.json({
                    success: true,
                    message: result.message,
                    linked: true // Ajoute un drapeau pour l'application mobile
                });
            }

            // Handles new connection / successful registration
            const token = await SessionUtils.create(result.user!.id);

            // Returns the token and user directly to mobile application
            return res.json({
                success: true,
                token: token,
                user: result.user
            });

        } catch (err: any) {
            const errorMessage = err instanceof Error ? err.message : "OAuth callback failed";
            // Returns a JSON error, not a redirect
            return res.status(400).json({
                success: false,
                message: errorMessage
            });
        }
    }

    static async setTokenFromOAuth(req: Request, res: Response) {
        const { token } = req.body;

        if (!token || typeof token !== 'string') {
            return res.status(400).json({ success: false, message: "No token provided" });
        }

        try {
            jwt.verify(token, JWT_SECRET);

            console.log("Setting cookie via /set-token API call");
            res.cookie("sessionToken", token, {
                httpOnly: true,
                secure: true,
                partitioned: true,
                sameSite: 'none'
            });
            return res.json({ success: true, message: "Session set" });
        } catch (err) {
            res.status(401).json({ success: false, message: "Invalid token" });
        }
    }

    static async getOauthConnectionfromUser(req: Request, res: Response) {
        const { id: userId } = res.locals.user;

        try {
            const result = await oauthService.getOauthConnectionsByUserId(userId);

            if (!result.success) {
                console.log(`The retrieval of the user (${userId}) connections failed.`);
                return res.status(400).json(result);
            }
            return res.json(result);
        } catch (error: any) {
            res.status(500).json({success: false, message: error.message});
        }
    }
}
