import { UserService } from "./user.service";
import { UserDto, CreateUserDto, UserResponse, UpdateUserDto } from "./user.interface";
import { Request, Response } from "express";

const userService = new UserService();

export class UserController {

    static async createUser(req: Request<{}, {}, CreateUserDto>, res: Response) {
        try {
            const data: CreateUserDto = req.body;
            const response: UserResponse = await userService.createUser(data);

            if (response.success) {
                return res.status(201).json({response});
            }

            if (response.message?.includes("Email already in use")) {
                return res.status(409).json({response});
            }

            return res.status(400).json({response});
        } catch (error: any) {
            console.log("Error on create user controller: ", error);
            res.status(500).json({message: 'Internal Server Error'});
        }
    }

    static async updateUser(req: Request<{ id: string }, {}, UpdateUserDto>, res: Response) {
        try {
            const {id} = req.params;
            const userIdToUpdate: string = id;
            const data: UpdateUserDto = req.body;
            const currentUserId: string = res.locals.user.id;

            const response: UserResponse = await userService.updateUser(userIdToUpdate, data, currentUserId);

            if (!response.success) {
                if (response.message?.startsWith("Forbidden")) {
                    return res.status(403).json({response});
                }
                if (response.message?.includes("not found")) {
                    return res.status(404).json({response});
                }
                if (response.message?.includes("Email already in use")) {
                    return res.status(409).json({response});
                }
                return res.status(500).json({response});
            }

            return res.status(200).json({response});
        } catch (error) {
            console.log("Error on update user controller: ", error);
            res.status(500).json({message: 'Internal Server Error'});
        }
    }

    static async getUserById(req: Request<{ id: string }>, res: Response) {
        try {
            const {id} = req.params;
            const userIdToGet: string = id;

            const response: UserResponse = await userService.getUserById(userIdToGet);

            if (!response.success) {
                if (response.message?.includes("not found")) {
                    return res.status(404).json({response});
                }
                return res.status(400).json({response});
            }

            res.status(200).json({response});
        } catch (error) {
            console.log("Error on get user by id controller", error);
            res.status(500).json({message: 'Internal Server Error'});
        }
    }

    static async getAllUsers(req: Request, res: Response) {
        try {
            const response: UserResponse = await userService.getAllUsers();

            if (!response.success) {
                return res.status(400).json({response});
            }

            res.status(200).json({response});
        } catch (error) {
            console.log("Error on get all users controller", error);
            res.status(500).json({message: 'Internal Server Error'});
        }
    }

    static async deleteUser(req: Request<{ id: string }>, res: Response) {
        try {
            const {id} = req.params;
            const userIdToDelete: string = id;
            const currentUserId: string = res.locals.user.id;

            const response: UserResponse = await userService.deleteUser(userIdToDelete, currentUserId);

            if (!response.success) {
                if (response.message?.startsWith("Forbidden")) {
                    return res.status(403).json({response});
                }
                if (response.message?.includes("not found")) {
                    return res.status(404).json({response});
                }
                return res.status(500).json({response});
            }

            return res.status(200).json({response});
        } catch (error) {
            console.log("Error on delete User controller", error);
            res.status(500).json({message: 'Internal Server Error'});
        }
    }
}