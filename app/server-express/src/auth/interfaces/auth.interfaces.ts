// Basic Auth Types

export interface RegisterRequest {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
}

export interface LoginRequest {
    email: string;
    password: string;
}

export interface AuthResponse {
    success: boolean;
    message?: string;
    user?: {
        id: string;
        firstName: string | null;
        lastName: string | null;
        email?: string;
    };
    sessionToken?: string;
    redirectUrl?: string;
    requiresEmailVerification?: boolean;
    pendingId?: string;
}

export interface AuthSession {
    id: string;
    userId: string;
    expiresAt: Date;
    user?: {
        id: string;
        firstName: string | null;
        lastName: string | null;
        email?: string;
    };
}

// OAuth2 Types

export type OAuthType = "AUTH" | "SERVICE";

export interface OAuthProvider {
    id: string;
    name: string;
    authorizationUrl: string;
    tokenUrl: string;
    userInfoUrl: string;
    clientId: string;
    clientSecret: string;
    scope: string[];
    redirectUri: string;
    params?: Record<string, string>;
}

export interface OAuthState {
    provider: string;
    redirectUrl?: string;
    csrfToken: string;
    timestamp: number;
    type?: OAuthType;
    serviceId?: string;
    userId?: string;
}

export interface OAuthTokenResponse {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
    scope?: string | string[];
    id_token?: string;
}

export interface OAuthUserInfo {
    id: string;
    email?: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    provider: string;
}

export interface OAuthLoginRequest {
    provider: string;
    redirectUrl?: string;
}

export interface OAuthServiceConnectionRequest {
    provider: string;
    serviceId: string;
    redirectUrl?: string;
}

export interface OAuthServiceConnectionResponse {
    success: boolean;
    message?: string;
    connection?: {
        id: string;
        provider: string;
        serviceId: string;
    };
    redirectUrl?: string;
}

export interface OAuthConnectionDto {
    id: string;
    userId: string;
    providerId: string;
    serviceId?: string | null;
    accessToken: string;
    refreshToken?: string | null;
    expiresAt?: Date | null;
    scope: string[];
    providerUserId?: string | null;
    providerUsername?: string | null;
    providerEmail?: string | null;
    providerAvatarUrl?: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateOAuthConnectionDto {
    userId: string;
    providerId: string;
    serviceId?: string;
    accessToken: string;
    refreshToken?: string;
    expiresAt?: Date;
    scope?: string[];
    providerUserId?: string;
    providerUsername?: string;
    providerEmail?: string;
    providerAvatarUrl?: string;
}

export type UpdateOAuthConnectionDto = Partial<CreateOAuthConnectionDto>;

export interface OAuthConnectionResponseDto {
    success: boolean;
    message?: string;
    result?: OAuthConnectionDto[] | OAuthConnectionDto;
}
