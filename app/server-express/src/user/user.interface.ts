/* User's Data Transfer Object interfaces */

export interface UserDto {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null | undefined;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface CreateUserDto {
    firstName?: string | null;
    lastName?: string | null;
    email: string;
    password: string;
}

export interface UpdateUserDto {
    firstName?: string;
    lastName?: string;
    email?: string | null;
}


/* User's response interfaces */

export interface UserResponse {
    success: boolean;
    message?: string;
    result?: UserDto | UserDto[];
}