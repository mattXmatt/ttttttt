import { Request, Response } from 'express';

// Set JWT_SECRET before any imports
process.env.JWT_SECRET = 'test-secret';

// Mock BasicAuthService
const mockRegister = jest.fn();
const mockLogin = jest.fn();
const mockLogout = jest.fn();

jest.mock('../../../src/auth/services/basic-auth.service', () => ({
    BasicAuthService: {
        register: mockRegister,
        login: mockLogin,
        logout: mockLogout,
    }
}));

// Mock UserService
const mockGetUserById = jest.fn();

jest.mock('../../../src/user/user.service', () => ({
    UserService: jest.fn().mockImplementation(() => ({
        getUserById: mockGetUserById
    }))
}));

// Mock JWT
const mockJwtSign = jest.fn();
jest.mock('jsonwebtoken', () => ({
    sign: mockJwtSign,
}));

// NOW import controller
import { AuthController } from '../../../src/auth/controllers/basic-auth.controller';

describe('AuthController (BasicAuth)', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();

        mockRequest = {
            body: {},
            cookies: {}
        };

        mockResponse = {
            json: jest.fn().mockReturnThis(),
            status: jest.fn().mockReturnThis(),
            cookie: jest.fn().mockReturnThis(),
            clearCookie: jest.fn().mockReturnThis(),
            locals: {}
        };
    });

    describe('register', () => {
        it('should register a new user successfully', async () => {
            const registerData = {
                email: 'newuser@example.com',
                password: 'SecurePass123!',
                name: 'John',
                surname: 'Doe'
            };

            mockRequest.body = registerData;

            mockRegister.mockResolvedValue({
                success: true,
                message: 'Registration successful',
                user: {
                    id: 1,
                    email: registerData.email,
                    name: registerData.name,
                    surname: registerData.surname
                }
            });

            mockJwtSign.mockReturnValue('jwt-token-123');

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockRegister).toHaveBeenCalledWith(registerData);
            expect(mockJwtSign).toHaveBeenCalledWith(
                { id: 1, email: registerData.email },
                'test-secret',
                { expiresIn: '60m' }
            );
            expect(mockResponse.cookie).toHaveBeenCalledWith(
                'sessionToken',
                'jwt-token-123',
                {
                    httpOnly: true,
                    secure: true,
                    partitioned: true,
                    sameSite: 'none'
                }
            );
            expect(mockResponse.status).toHaveBeenCalledWith(201);
            expect(mockResponse.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    sessionToken: 'jwt-token-123'
                })
            );
        });

        it('should reject registration with missing email', async () => {
            mockRequest.body = {
                password: 'SecurePass123!',
                name: 'John',
                surname: 'Doe'
            };

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Missing required fields'
            });
            expect(mockRegister).not.toHaveBeenCalled();
        });

        it('should reject registration with missing password', async () => {
            mockRequest.body = {
                email: 'test@example.com',
                name: 'John',
                surname: 'Doe'
            };

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Missing required fields'
            });
        });

        it('should reject registration with missing name', async () => {
            mockRequest.body = {
                email: 'test@example.com',
                password: 'SecurePass123!',
                surname: 'Doe'
            };

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Missing required fields'
            });
        });

        it('should reject registration with missing surname', async () => {
            mockRequest.body = {
                email: 'test@example.com',
                password: 'SecurePass123!',
                name: 'John'
            };

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Missing required fields'
            });
        });

        it('should handle duplicate email error', async () => {
            mockRequest.body = {
                email: 'existing@example.com',
                password: 'SecurePass123!',
                name: 'John',
                surname: 'Doe'
            };

            mockRegister.mockResolvedValue({
                success: false,
                message: 'Email already exists'
            });

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Email already exists'
            });
        });

        it('should handle weak password error', async () => {
            mockRequest.body = {
                email: 'test@example.com',
                password: '123',
                name: 'John',
                surname: 'Doe'
            };

            mockRegister.mockResolvedValue({
                success: false,
                message: 'Password too weak'
            });

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Password too weak'
            });
        });

        it('should handle service returning no user ID', async () => {
            mockRequest.body = {
                email: 'test@example.com',
                password: 'SecurePass123!',
                name: 'John',
                surname: 'Doe'
            };

            mockRegister.mockResolvedValue({
                success: true,
                message: 'Registration successful',
                user: {
                    email: 'test@example.com',
                    name: 'John',
                    surname: 'Doe'
                } as any
            });

            await AuthController.register(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(500);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Internal server error: User ID not found after registration.'
            });
        });
    });

    describe('login', () => {
        it('should login user successfully', async () => {
            const loginData = {
                email: 'user@example.com',
                password: 'SecurePass123!'
            };

            mockRequest.body = loginData;

            mockLogin.mockResolvedValue({
                success: true,
                message: 'Login successful',
                user: {
                    id: 5,
                    email: loginData.email,
                    name: 'John',
                    surname: 'Doe'
                }
            });

            mockJwtSign.mockReturnValue('login-jwt-token');

            await AuthController.login(mockRequest as Request, mockResponse as Response);

            expect(mockLogin).toHaveBeenCalledWith(loginData);
            expect(mockJwtSign).toHaveBeenCalledWith(
                { id: 5, email: loginData.email },
                'test-secret',
                { expiresIn: '60m' }
            );
            expect(mockResponse.cookie).toHaveBeenCalledWith(
                'sessionToken',
                'login-jwt-token',
                {
                    httpOnly: true,
                    secure: true,
                    partitioned: true,
                    sameSite: 'none'
                }
            );
            expect(mockResponse.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    success: true,
                    sessionToken: 'login-jwt-token'
                })
            );
        });

        it('should reject login with missing email', async () => {
            mockRequest.body = {
                password: 'SecurePass123!'
            };

            await AuthController.login(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Email and password are required'
            });
            expect(mockLogin).not.toHaveBeenCalled();
        });

        it('should reject login with missing password', async () => {
            mockRequest.body = {
                email: 'user@example.com'
            };

            await AuthController.login(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(400);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Email and password are required'
            });
        });

        it('should handle invalid credentials', async () => {
            mockRequest.body = {
                email: 'user@example.com',
                password: 'WrongPassword'
            };

            mockLogin.mockResolvedValue({
                success: false,
                message: 'Invalid credentials'
            });

            await AuthController.login(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Invalid credentials'
            });
        });

        it('should handle non-existent user', async () => {
            mockRequest.body = {
                email: 'nonexistent@example.com',
                password: 'SomePassword123!'
            };

            mockLogin.mockResolvedValue({
                success: false,
                message: 'User not found'
            });

            await AuthController.login(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'User not found'
            });
        });

        it('should handle service returning no user ID', async () => {
            mockRequest.body = {
                email: 'user@example.com',
                password: 'SecurePass123!'
            };

            mockLogin.mockResolvedValue({
                success: true,
                user: {
                    email: 'user@example.com'
                } as any
            });

            await AuthController.login(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(500);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Internal server error: User ID not found after registration.'
            });
        });
    });

    describe('me', () => {
        it('should return current user information', async () => {
            const userId = 1;
            const userData = {
                id: userId,
                email: 'user@example.com',
                name: 'John',
                surname: 'Doe',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            mockResponse.locals = { user: { id: userId } };

            mockGetUserById.mockResolvedValue({
                success: true,
                result: userData
            });

            await AuthController.me(mockRequest as Request, mockResponse as Response);

            expect(mockGetUserById).toHaveBeenCalledWith(userId);
            expect(mockResponse.json).toHaveBeenCalledWith({
                success: true,
                result: userData
            });
        });

        it('should handle invalid session', async () => {
            mockResponse.locals = { user: { id: 999 } };

            mockGetUserById.mockResolvedValue({
                success: false,
                message: 'User not found'
            });

            await AuthController.me(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'User not found'
            });
        });

        it('should handle database error', async () => {
            mockResponse.locals = { user: { id: 1 } };

            mockGetUserById.mockResolvedValue({
                success: false,
                message: 'Database connection error'
            });

            await AuthController.me(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Database connection error'
            });
        });
    });

    describe('logout', () => {
        it('should logout user successfully', async () => {
            const sessionToken = 'valid-session-token';
            mockRequest.cookies = { sessionToken };

            mockLogout.mockResolvedValue(true);

            await AuthController.logout(mockRequest as Request, mockResponse as Response);

            expect(mockLogout).toHaveBeenCalledWith(sessionToken);
            expect(mockResponse.clearCookie).toHaveBeenCalledWith('sessionToken');
            expect(mockResponse.json).toHaveBeenCalledWith({ success: true });
        });

        it('should handle logout with no session token', async () => {
            mockRequest.cookies = {};

            await AuthController.logout(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'No session token provided'
            });
            expect(mockLogout).not.toHaveBeenCalled();
        });

        it('should handle logout failure gracefully', async () => {
            const sessionToken = 'some-token';
            mockRequest.cookies = { sessionToken };

            mockLogout.mockResolvedValue(false);

            await AuthController.logout(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.clearCookie).toHaveBeenCalledWith('sessionToken');
            expect(mockResponse.json).toHaveBeenCalledWith({ success: false });
        });

        it('should clear cookie even if service fails', async () => {
            const sessionToken = 'token-that-fails';
            mockRequest.cookies = { sessionToken };

            mockLogout.mockRejectedValue(new Error('Service error'));

            await expect(
                AuthController.logout(mockRequest as Request, mockResponse as Response)
            ).rejects.toThrow('Service error');

            expect(mockResponse.clearCookie).toHaveBeenCalledWith('sessionToken');
        });
    });
});
