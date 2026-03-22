import nodemailer from "nodemailer";
import { env } from "../../env";

export class EmailService {
    private static transporter = nodemailer.createTransport({
        host: env.EMAIL_HOST,
        port: env.EMAIL_PORT,
        secure: env.EMAIL_SECURE,
        auth: env.EMAIL_USER && env.EMAIL_PASSWORD ? {
            user: env.EMAIL_USER,
            pass: env.EMAIL_PASSWORD,
        } : undefined,
    });

    static async sendVerificationCode(email: string, code: string): Promise<void> {
        const mailOptions = {
            from: env.EMAIL_FROM,
            to: email,
            subject: "AREA - Email Verification Code",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Email Verification</h2>
                    <p>Your verification code is:</p>
                    <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
                        ${code}
                    </div>
                    <p>This code will expire in 10 minutes.</p>
                    <p>If you didn't request this code, please ignore this email.</p>
                    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
                    <p style="color: #666; font-size: 12px;">This is an automated message from AREA. Please do not reply.</p>
                </div>
            `,
            text: `Your AREA verification code is: ${code}\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this code, please ignore this email.`,
        };

        try {
            await this.transporter.sendMail(mailOptions);
            console.log(`Verification code sent to ${email}`);
        } catch (error) {
            console.error("Error sending verification email:", error);
            throw new Error("Failed to send verification email");
        }
    }

    static async sendAccountLinkingNotification(email: string, provider: string): Promise<void> {
        const mailOptions = {
            from: env.EMAIL_FROM,
            to: email,
            subject: "AREA - Account Linked Successfully",
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Account Linked</h2>
                    <p>Your ${provider} account has been successfully linked to your AREA account.</p>
                    <p>You can now use this provider to log in and create automations.</p>
                    <p>If you didn't authorize this action, please contact support immediately.</p>
                    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
                    <p style="color: #666; font-size: 12px;">This is an automated message from AREA. Please do not reply.</p>
                </div>
            `,
            text: `Your ${provider} account has been successfully linked to your AREA account.\n\nYou can now use this provider to log in and create automations.\n\nIf you didn't authorize this action, please contact support immediately.`,
        };

        try {
            await this.transporter.sendMail(mailOptions);
        } catch (error) {
            console.error("Error sending account linking notification:", error);
        }
    }
}
