import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Mock PrismaClient
const mockPrismaUser = {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
};

jest.mock('@prisma/client', () => {
    return {
        PrismaClient: jest.fn().mockImplementation(() => ({
            user: mockPrismaUser,
        })),
    };
});

// Mock bcrypt
jest.mock('bcrypt');

import { UserRepository } from '../../src/user/user.repository';
import { CreateUserDto, UpdateUserDto } from '../../src/user/user.interface';

describe('UserRepository', () => {
    let userRepository: UserRepository;

    const mockUser: User = {
        id: 1,
        name: 'John',
        surname: 'Doe',
        email: 'john.doe@example.com',
        password: 'hashedpassword123',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
    };

    beforeEach(() => {
        jest.clearAllMocks();
        userRepository = new UserRepository();
    });

    describe('createUser', () => {
        it('should create user with hashed password', async () => {
            const createData: CreateUserDto = {
                name: 'John',
                surname: 'Doe',
                email: 'john.doe@example.com',
                password: 'plain-password',
            };

            (bcrypt.hash as jest.Mock).mockResolvedValue('hashedpassword123');
            mockPrismaUser.create.mockResolvedValue(mockUser);

            const result = await userRepository.createUser(createData);

            expect(bcrypt.hash).toHaveBeenCalledWith('plain-password', 10);
            expect(mockPrismaUser.create).toHaveBeenCalledWith({
                data: {
                    name: 'John',
                    surname: 'Doe',
                    email: 'john.doe@example.com',
                    password: 'hashedpassword123',
                },
            });
            expect(result).toEqual({
                id: 1,
                name: 'John',
                surname: 'Doe',
                email: 'john.doe@example.com',
                createdAt: mockUser.createdAt,
                updatedAt: mockUser.updatedAt,
            });
            expect(result).not.toHaveProperty('password');
        });

        it('should create user without password', async () => {
            const createData: CreateUserDto = {
                name: 'Jane',
                surname: 'Smith',
                email: 'jane@example.com',
            };

            const userWithoutPassword = { ...mockUser, password: undefined };
            mockPrismaUser.create.mockResolvedValue(userWithoutPassword);

            const result = await userRepository.createUser(createData);

            expect(bcrypt.hash).not.toHaveBeenCalled();
            expect(mockPrismaUser.create).toHaveBeenCalledWith({
                data: {
                    name: 'Jane',
                    surname: 'Smith',
                    email: 'jane@example.com',
                    password: undefined,
                },
            });
            expect(result).not.toHaveProperty('password');
        });

        it('should handle bcrypt hashing errors', async () => {
            const createData: CreateUserDto = {
                name: 'Test',
                surname: 'User',
                email: 'test@example.com',
                password: 'password',
            };

            (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('Hashing failed'));

            await expect(userRepository.createUser(createData)).rejects.toThrow('Hashing failed');
        });

        it('should handle database creation errors', async () => {
            const createData: CreateUserDto = {
                name: 'Test',
                surname: 'User',
                email: 'test@example.com',
                password: 'password',
            };

            (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
            mockPrismaUser.create.mockRejectedValue(new Error('Database error'));

            await expect(userRepository.createUser(createData)).rejects.toThrow('Database error');
        });
    });

    describe('getAllUsers', () => {
        it('should return all users', async () => {
            const mockUsers = [
                mockUser,
                { ...mockUser, id: 2, email: 'jane@example.com', name: 'Jane' },
            ];

            mockPrismaUser.findMany.mockResolvedValue(mockUsers);

            const result = await userRepository.getAllUsers();

            expect(mockPrismaUser.findMany).toHaveBeenCalled();
            expect(result).toHaveLength(2);
            expect(result![0]).not.toHaveProperty('password');
            expect(result![1]).not.toHaveProperty('password');
        });

        it('should return empty array when no users exist', async () => {
            mockPrismaUser.findMany.mockResolvedValue([]);

            const result = await userRepository.getAllUsers();

            expect(result).toEqual([]);
        });

        it('should return null when findMany returns null', async () => {
            mockPrismaUser.findMany.mockResolvedValue(null);

            const result = await userRepository.getAllUsers();

            expect(result).toBeNull();
        });
    });

    describe('getUserById', () => {
        it('should return user by id', async () => {
            mockPrismaUser.findUnique.mockResolvedValue(mockUser);

            const result = await userRepository.getUserById(1);

            expect(mockPrismaUser.findUnique).toHaveBeenCalledWith({
                where: { id: 1 },
            });
            expect(result).toEqual({
                id: 1,
                name: 'John',
                surname: 'Doe',
                email: 'john.doe@example.com',
                createdAt: mockUser.createdAt,
                updatedAt: mockUser.updatedAt,
            });
            expect(result).not.toHaveProperty('password');
        });

        it('should return null if user not found', async () => {
            mockPrismaUser.findUnique.mockResolvedValue(null);

            const result = await userRepository.getUserById(999);

            expect(result).toBeNull();
        });

        it('should handle database errors', async () => {
            mockPrismaUser.findUnique.mockRejectedValue(new Error('Database error'));

            await expect(userRepository.getUserById(1)).rejects.toThrow('Database error');
        });
    });

    describe('getUserByEmail', () => {
        it('should return user by email', async () => {
            mockPrismaUser.findUnique.mockResolvedValue(mockUser);

            const result = await userRepository.getUserByEmail('john.doe@example.com');

            expect(mockPrismaUser.findUnique).toHaveBeenCalledWith({
                where: { email: 'john.doe@example.com' },
            });
            expect(result).not.toHaveProperty('password');
        });

        it('should return null if user not found', async () => {
            mockPrismaUser.findUnique.mockResolvedValue(null);

            const result = await userRepository.getUserByEmail('nonexistent@example.com');

            expect(result).toBeNull();
        });
    });

    describe('getFullUserByEmail', () => {
        it('should return full user including password', async () => {
            mockPrismaUser.findUnique.mockResolvedValue(mockUser);

            const result = await userRepository.getFullUserByEmail('john.doe@example.com');

            expect(mockPrismaUser.findUnique).toHaveBeenCalledWith({
                where: { email: 'john.doe@example.com' },
            });
            expect(result).toEqual(mockUser);
            expect(result).toHaveProperty('password');
        });

        it('should return null if user not found', async () => {
            mockPrismaUser.findUnique.mockResolvedValue(null);

            const result = await userRepository.getFullUserByEmail('nonexistent@example.com');

            expect(result).toBeNull();
        });
    });

    describe('deleteUser', () => {
        it('should delete user and return dto', async () => {
            mockPrismaUser.delete.mockResolvedValue(mockUser);

            const result = await userRepository.deleteUser(1);

            expect(mockPrismaUser.delete).toHaveBeenCalledWith({
                where: { id: 1 },
            });
            expect(result).toEqual({
                id: 1,
                name: 'John',
                surname: 'Doe',
                email: 'john.doe@example.com',
                createdAt: mockUser.createdAt,
                updatedAt: mockUser.updatedAt,
            });
            expect(result).not.toHaveProperty('password');
        });

        it('should handle deletion errors', async () => {
            mockPrismaUser.delete.mockRejectedValue(new Error('Cannot delete'));

            await expect(userRepository.deleteUser(1)).rejects.toThrow('Cannot delete');
        });
    });

    describe('updateUser', () => {
        it('should update user with provided data', async () => {
            const updateData: UpdateUserDto = {
                name: 'Johnny',
                surname: 'Doe Jr.',
            };

            const updatedUser = { ...mockUser, name: 'Johnny', surname: 'Doe Jr.' };
            mockPrismaUser.update.mockResolvedValue(updatedUser);

            const result = await userRepository.updateUser(1, updateData);

            expect(mockPrismaUser.update).toHaveBeenCalledWith({
                data: updateData,
                where: { id: 1 },
            });
            expect(result).toEqual({
                id: 1,
                name: 'Johnny',
                surname: 'Doe Jr.',
                email: 'john.doe@example.com',
                createdAt: mockUser.createdAt,
                updatedAt: mockUser.updatedAt,
            });
            expect(result).not.toHaveProperty('password');
        });

        it('should update only email', async () => {
            const updateData: UpdateUserDto = {
                email: 'newemail@example.com',
            };

            const updatedUser = { ...mockUser, email: 'newemail@example.com' };
            mockPrismaUser.update.mockResolvedValue(updatedUser);

            const result = await userRepository.updateUser(1, updateData);

            expect(result.email).toBe('newemail@example.com');
        });

        it('should handle update errors', async () => {
            const updateData: UpdateUserDto = { name: 'Test' };

            mockPrismaUser.update.mockRejectedValue(new Error('Update failed'));

            await expect(userRepository.updateUser(1, updateData)).rejects.toThrow('Update failed');
        });

        it('should handle empty update data', async () => {
            const updateData: UpdateUserDto = {};

            mockPrismaUser.update.mockResolvedValue(mockUser);

            const result = await userRepository.updateUser(1, updateData);

            expect(mockPrismaUser.update).toHaveBeenCalledWith({
                data: {},
                where: { id: 1 },
            });
            expect(result).toBeDefined();
        });
    });
});
