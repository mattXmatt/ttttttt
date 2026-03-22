import bcrypt from "bcrypt";
import { env } from "../../env"

export const PasswordUtils = {
    hash: async (password: string): Promise<string> => {
        return bcrypt.hash(password, env.BCRYPT_ROUNDS);
    },
    verify: async (password: string, hash: string): Promise<boolean> => {
        return bcrypt.compare(password, hash);
    },
    validate: (password: string): { valid: boolean; message?: string } => {
        if (password.length < 8) {
            return {valid: false, message: "Password must be at least 8 characters"};
        }
        if (!/[A-Z]/.test(password)) {
            return {valid: false, message: "Password must contain an uppercase letter"};
        }
        if (!/[a-z]/.test(password)) {
            return {valid: false, message: "Password must contain a lowecase letter"};
        }
        if (!/[0-9]/.test(password)) {
            return {valid: false, message: "Password must contain a number"};
        }
        return { valid: true};
    },
};