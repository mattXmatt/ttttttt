import { prisma } from "../../config/prisma"
import { PasswordUtils } from "../utils/password.utils";
import { SessionUtils } from "../utils/session.utils";
import { RegisterRequest, LoginRequest, AuthResponse } from "../interfaces/auth.interfaces";

export class BasicAuthService {
    static validateEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    static async emailExists(email: string): Promise<boolean> {
        const user = await prisma.user.findUnique({ where: { email } });
        return user !== null;
    }

    static async register(data: RegisterRequest): Promise<AuthResponse> {
        if (!this.validateEmail(data.email)) {
            return { success: false, message: "Invalid email format" };
        }

        const passwordValidation = PasswordUtils.validate(data.password);
        if (!passwordValidation.valid) {
            return { success: false, message: passwordValidation.message };
        }

        if (await this.emailExists(data.email)) {
            return { success: false, message: "Email already registered" };
        }

        try {
            const hashedPassword = await PasswordUtils.hash(data.password);

            const user = await prisma.user.create({
                data: {
                    email: data.email,
                    password: hashedPassword,
                    firstName: data.firstName ?? undefined,
                    lastName: data.lastName ?? undefined,
                },
            });

            return {
                success: true,
                user: {
                    id: user.id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email ?? undefined,
                }
            };
        } catch (error) {
            console.error("Registration error:", error);
            return { success: false, message: "Registration failed. Please try again." };
        }
    }

    static async login(data: LoginRequest): Promise<AuthResponse> {
        try {
            const user = await prisma.user.findUnique({ where: { email: data.email } });

            if (!user || !user.password) {
                return { success: false, message: "Invalid email or password" };
            }

            const isPasswordValid = await PasswordUtils.verify(data.password, user.password);
            if (!isPasswordValid) {
                return { success: false, message: "Invalid email or password" };
            }

            return {
                success: true,
                user: {
                    id: user.id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email ?? undefined,
                },
            };
        } catch (error) {
            console.error("Login error:", error);
            return { success: false, message: "Login failed. Please try again." };
        }
    }

    static async logout(sessionToken: string): Promise<boolean> {
        return SessionUtils.delete(sessionToken);
    }

    static async getCurrentUser(sessionToken: string): Promise<AuthResponse> {
        const session = await SessionUtils.validate(sessionToken);
        if (!session) {
            return { success: false, message: "Invalid or expired session" };
        }

        return { success: true, user: session.user };
    }
}