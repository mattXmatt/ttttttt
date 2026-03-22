import { Prisma, PrismaClient, User } from '@prisma/client';
import { CreateUserDto, UserDto, UpdateUserDto } from './user.interface';

const prisma = new PrismaClient();

export class UserRepository {

    private _mapUserToDto(user: User): UserDto {
        return {
            id: user.id,
            firstName: user.firstName ?? null,
            lastName: user.lastName ?? null,
            email: user.email ?? undefined,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        };
    }

    async createUser(data: CreateUserDto): Promise<UserDto> {
        const newUser = await prisma.user.create({
            data: {
                firstName: data.firstName ?? undefined,
                lastName: data.lastName ?? undefined,
                email: data.email,
                password: data.password
            }
        });

        return this._mapUserToDto(newUser);
    }

    async getAllUsers(): Promise<UserDto[] | null> {
        const users = await prisma.user.findMany();

        if (!users) {
            return null;
        }

        return users.map(this._mapUserToDto);
    }

    async getUserById(id: string): Promise<UserDto | null> {
        const user = await prisma.user.findUnique({
            where: { id }
        });

        if (!user) {
            return null;
        }

        return this._mapUserToDto(user);
    }

    async getUserByEmail(email: string): Promise<UserDto | null> {
        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            return null;
        }

        return this._mapUserToDto(user);
    }

    async getFullUserByEmail(email: string): Promise<User | null> {
        const user = await prisma.user.findUnique({
            where: { email }
        });
        return user;
    }

    async deleteUser(id: string): Promise<UserDto> {
        const deletedUser = await prisma.user.delete({
            where: { id }
        });

        return this._mapUserToDto(deletedUser);
    }

    async updateUser(id: string, data: UpdateUserDto): Promise<UserDto> {
        const updatedUser = await prisma.user.update({
            data: {
                ...data,
                email: data.email ?? undefined,
            },
            where: { id }
        });

        return this._mapUserToDto(updatedUser);
    }
}