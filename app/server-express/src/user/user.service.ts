import { UserRepository } from "./user.repository";
import { UserDto, CreateUserDto, UpdateUserDto, UserResponse } from "./user.interface";
import { Prisma } from "@prisma/client";

export class UserService {

    private userRepository: UserRepository;

    constructor() {
        this.userRepository = new UserRepository();
    }
    
    async createUser(data: CreateUserDto): Promise<UserResponse> {
        try {
            const newUser: UserDto = await this.userRepository.createUser(data);
            return { success: true, result: newUser };
        } catch (error: any) {

            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                return { success: false, message: "Email already in use." };
            }
            console.error("Error on create user service: ", error);
            return { success: false, message: "Failed to create user" };
        }
    }

    async updateUser(id: string, data: UpdateUserDto, currentUserId: string): Promise<UserResponse> {
        try {
            if (id !== currentUserId) {
                return { success: false, message: "Forbidden: You can only update your own profile." };
            }

            if (data.email) {
                const existingUser = await this.userRepository.getUserByEmail(data.email);
                if (existingUser && existingUser.id !== id) {
                    return { success: false, message: "Email already in use by another user." };
                }
            }

            const updatedUser: UserDto = await this.userRepository.updateUser(id, data);
            return { success: true, result: updatedUser };
        } catch (error: any) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
                return { success: false, message: "User not found." };
            }
            console.error("Error on update user service: ", error);
            return { success: false, message: "Failed to update user" };
        }
    }

    async deleteUser(id: string, currentUserId: string): Promise<UserResponse> {
        try {
            if (id !== currentUserId) {
                return { success: false, message: "Forbidden: You can only delete your own profile." };
            }

            const deletedUser = await this.userRepository.deleteUser(id);
            return { success: true, result: deletedUser };
        } catch (error: any) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
                return { success: false, message: "User not found." };
            }
            console.error("Error on delete user service: ", error);
            return { success: false, message: "Failed to delete user" };
        }
    }

    async getUserById(id: string): Promise<UserResponse> {
        try {
            const user: UserDto | null = await this.userRepository.getUserById(id);
            if (!user) {
                return { success: false, message: "User not found." };
            }
            return { success: true, result: user };
        } catch (error: any) {
            console.error("Error on get user by id service: ", error);
            return { success: false, message: "Failed to get user" };
        }
    }

    async getAllUsers(): Promise<UserResponse> {
        try {
            const users: UserDto[] | null = await this.userRepository.getAllUsers();

            if (users === null) {
                return { success: true, result: [] };
            }
            return { success: true, result: users };
        } catch (error: any) {
            console.error("Error on get all users service: ", error);
            return { success: false, message: "Failed to get all users" };
        }
    }
}