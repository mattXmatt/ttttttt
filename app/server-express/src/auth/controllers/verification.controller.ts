import { Request, Response } from "express";
import { VerificationService } from "../services/verification.service";
import { OAuthUserService } from "../services/oauth-user.service";
import { EmailService } from "../services/email.service";

export class VerificationController {
    static async sendVerificationCode(req: Request, res: Response) {
        try {
            const { pendingId, email } = req.body;

            if (!pendingId || !email) {
                return res.status(400).json({
                    success: false,
                    message: "Pending ID and email are required",
                });
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid email format",
                });
            }

            await VerificationService.createAndSendCode(email, pendingId);

            return res.status(200).json({
                success: true,
                message: "Verification code sent to your email",
            });
        } catch (error) {
            console.error("Error sending verification code:", error);
            return res.status(500).json({
                success: false,
                message: "Failed to send verification code",
            });
        }
    }

    static async validateCodeAndCompleteOAuth(req: Request, res: Response) {
        try {
            const { pendingId, email, code } = req.body;

            if (!pendingId || !email || !code) {
                return res.status(400).json({
                    success: false,
                    message: "Pending ID, email, and code are required",
                });
            }

            const isValid = await VerificationService.validateCode(pendingId, code);

            if (!isValid) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or expired verification code",
                });
            }

            const authResult = await OAuthUserService.completeEmailVerification(
                pendingId,
                email
            );

            if (!authResult.success) {
                return res.status(400).json(authResult);
            }

            if (authResult.sessionToken) {
                res.cookie("sessionToken", authResult.sessionToken, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production",
                    sameSite: "lax",
                    maxAge: 7 * 24 * 60 * 60 * 1000,
                });
            }

            if (authResult.user?.email) {
                await EmailService.sendAccountLinkingNotification(
                    authResult.user.email,
                    "OAuth provider"
                );
            }

            return res.status(200).json(authResult);
        } catch (error) {
            console.error("Error validating verification code:", error);
            return res.status(500).json({
                success: false,
                message: "Failed to complete email verification",
            });
        }
    }
}
