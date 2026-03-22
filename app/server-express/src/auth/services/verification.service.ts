import { EmailService } from "./email.service";
import crypto from "crypto";

interface VerificationData {
    code: string;
    expiresAt: Date;
    email: string;
}

const verificationCodes = new Map<string, VerificationData>();

export class VerificationService {
    private static CODE_EXPIRY_MINUTES = 10;
    private static CODE_LENGTH = 6;

    static generateCode(): string {
        return crypto.randomInt(0, 999999).toString().padStart(this.CODE_LENGTH, "0");
    }

    static async createAndSendCode(email: string, identifier?: string): Promise<string> {
        const code = this.generateCode();
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + this.CODE_EXPIRY_MINUTES);

        const id = identifier || email;
        verificationCodes.set(id, { code, expiresAt, email });

        await EmailService.sendVerificationCode(email, code);

        return code;
    }

    static async validateCode(identifier: string, code: string): Promise<boolean> {
        const verification = verificationCodes.get(identifier);

        if (!verification || verification.code !== code) {
            return false;
        }

        if (verification.expiresAt < new Date()) {
            verificationCodes.delete(identifier);
            return false;
        }

        verificationCodes.delete(identifier);

        return true;
    }

    static async cleanExpiredTokens(): Promise<void> {
        const now = new Date();
        for (const [id, verification] of verificationCodes.entries()) {
            if (verification.expiresAt < now) {
                verificationCodes.delete(id);
            }
        }
    }
}

