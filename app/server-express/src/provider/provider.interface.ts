
export interface ProviderDto {
  id: string;
  name: string;
  displayName: string;
  description?: string | null;
  iconUrl?: string | null;
  websiteUrl?: string | null;
  requiresOAuth: boolean;
  oauthProvider?: string | null;
  authorizationUrl?: string | null;
  tokenUrl?: string | null;
  userInfoUrl?: string | null;
  defaultScope?: string[];
  oauthParams?: Record<string, string> | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProviderDto {
  name: string;
  displayName: string;
  description?: string | null;
  iconUrl?: string | null;
  websiteUrl?: string | null;
  requiresOAuth: boolean;
  oauthProvider?: string | null;
  authorizationUrl?: string | null;
  tokenUrl?: string | null;
  userInfoUrl?: string | null;
  defaultScope?: string[];
  oauthParams?: Record<string, string> | null;
  isActive?: boolean;
}

export interface UpdateProviderDto {
  name?: string;
  displayName?: string;
  description?: string | null;
  iconUrl?: string | null;
  websiteUrl?: string | null;
  requiresOAuth?: boolean;
  oauthProvider?: string | null;
  authorizationUrl?: string | null;
  tokenUrl?: string | null;
  userInfoUrl?: string | null;
  defaultScope?: string[];
  oauthParams?: Record<string, string> | null;
  isActive?: boolean;
}

export interface ResponseProvider {
  success: boolean;
  message?: string;
  result?: ProviderDto | ProviderDto[];
}
