# Providers

A **Provider** manages OAuth authentication for third-party services.

## Overview

Providers handle OAuth flow for authenticating users with external services. Each provider defines OAuth endpoints, required scopes, additional parameters, and provider metadata.

## File Location

```
src/config/providers/{provider-name}/provider.json
```

## Field Reference

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique identifier (lowercase, no spaces) |
| `name` | string | Yes | Provider name (usually matches id) |
| `displayName` | string | Yes | Human-readable name for UI |
| `description` | string | Yes | Brief description |
| `iconUrl` | string | No | URL to provider icon/logo |
| `websiteUrl` | string | No | Provider's official website |
| `requiresOAuth` | boolean | Yes | Whether provider uses OAuth |
| `oauthProvider` | string | Conditional | OAuth provider name (required if requiresOAuth=true) |
| `authorizationUrl` | string | Conditional | OAuth authorization endpoint |
| `tokenUrl` | string | Conditional | OAuth token endpoint |
| `userInfoUrl` | string | Conditional | User info endpoint |
| `defaultScope` | string[] | Conditional | Default OAuth scopes (array or comma-separated) |
| `oauthParams` | object | No | Additional OAuth query parameters |
| `isActive` | boolean | Yes | Whether provider is enabled |

## Configuration Examples

### Basic OAuth Provider

```json
{
  "id": "discord",
  "name": "discord",
  "displayName": "Discord",
  "description": "Connect your Discord account",
  "iconUrl": "https://img.icons8.com/?size=100&id=30998&format=png&color=000000",
  "websiteUrl": "https://discord.com",

  "requiresOAuth": true,
  "oauthProvider": "discord",
  "authorizationUrl": "https://discord.com/api/oauth2/authorize",
  "tokenUrl": "https://discord.com/api/oauth2/token",
  "userInfoUrl": "https://discord.com/api/users/@me",
  "defaultScope": ["identify", "email"],

  "isActive": true
}
```

### Provider with Additional OAuth Parameters

```json
{
  "id": "google",
  "name": "google",
  "displayName": "Google",
  "description": "Connect your Google services",
  "iconUrl": "https://img.icons8.com/?size=100&id=17949&format=png&color=000000",
  "websiteUrl": "https://www.google.com",

  "requiresOAuth": true,
  "oauthProvider": "google",
  "authorizationUrl": "https://accounts.google.com/o/oauth2/v2/auth",
  "tokenUrl": "https://oauth2.googleapis.com/token",
  "userInfoUrl": "https://www.googleapis.com/oauth2/v2/userinfo",
  "defaultScope": ["openid", "email", "profile"],
  "oauthParams": {
    "access_type": "offline",
    "prompt": "consent"
  },

  "isActive": true
}
```

### Non-OAuth Provider

```json
{
  "id": "weather",
  "name": "weather",
  "displayName": "Weather Service",
  "description": "Get weather information",
  "iconUrl": "https://example.com/icons/weather.svg",
  "websiteUrl": "https://weather.example.com",

  "requiresOAuth": false,

  "isActive": true
}
```

## Common OAuth Endpoints

**Discord:**
- Authorization: `https://discord.com/api/oauth2/authorize`
- Token: `https://discord.com/api/oauth2/token`
- User Info: `https://discord.com/api/users/@me`

**GitHub:**
- Authorization: `https://github.com/login/oauth/authorize`
- Token: `https://github.com/login/oauth/access_token`
- User Info: `https://api.github.com/user`

**Google:**
- Authorization: `https://accounts.google.com/o/oauth2/v2/auth`
- Token: `https://oauth2.googleapis.com/token`
- User Info: `https://www.googleapis.com/oauth2/v2/userinfo`

**Spotify:**
- Authorization: `https://accounts.spotify.com/authorize`
- Token: `https://accounts.spotify.com/api/token`
- User Info: `https://api.spotify.com/v1/me`

## OAuth Scopes

### Common Scopes by Provider

**Discord:** `["identify", "email", "guilds", "bot"]`

**GitHub:** `["user:email", "repo", "notifications"]`

**Google:** `["openid", "email", "profile", "https://www.googleapis.com/auth/gmail.readonly"]`

**Spotify:** `["user-read-email", "user-read-private", "playlist-modify-public"]`

## OAuth Parameters

The `oauthParams` field adds extra parameters to the OAuth authorization URL.

**Common parameters:**

```json
{
  "oauthParams": {
    "access_type": "offline",      // Request refresh token
    "prompt": "consent",            // Force consent screen
    "response_type": "code",        // Authorization code flow
    "include_granted_scopes": true  // Incrementally request scopes
  }
}
```

## User Info Normalization

Each provider must have a corresponding `oauth-userinfo-normalizer.ts` file that normalizes user info into this standard format:

```typescript
{
    id: string;           // Required: Unique user ID from provider
    email?: string;       // User's email address
    name?: string;        // Full display name
    firstName?: string;   // First name
    lastName?: string;    // Last name
    avatar?: string;      // Profile picture URL
    provider: string;     // Provider name (e.g., "discord", "github")
}
```

## Environment Variables

Provider OAuth credentials are stored in environment variables:

```env
# Discord
DISCORD_CLIENT_ID=your_client_id
DISCORD_CLIENT_SECRET=your_client_secret

# GitHub
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret

# Google
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret

# Spotify
SPOTIFY_CLIENT_ID=your_client_id
SPOTIFY_CLIENT_SECRET=your_client_secret
```

### Using Environment Variables in Executors

Trigger and action executors can access:
- `connection.accessToken` - User's OAuth access token
- `connection.refreshToken` - User's OAuth refresh token
- `configuration.*` - User-configured parameters
- `process.env.*` - Environment variables from `.env`

```typescript
export class MyTrigger {
    async execute(connection: any, configuration: any): Promise<any> {
        const accessToken = connection?.accessToken;
        const apiKey = process.env.PROVIDER_API_KEY;
        const clientId = process.env.PROVIDER_CLIENT_ID;

        const response = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Client-Id": clientId
            }
        });
    }
}
```

## OAuth Flow

1. User clicks "Connect {Provider}"
2. System redirects to `authorizationUrl` with client ID and scopes
3. User grants permissions on provider's site
4. Provider redirects back with authorization code
5. System exchanges code for access token at `tokenUrl`
6. System fetches user info from `userInfoUrl`
7. User info is normalized and stored in database

## Provider Icons

**Icon sources:**
- Icons8: `https://img.icons8.com/?size=100&id={ICON_ID}&format=png&color=000000`
- Direct URLs: Link to official brand assets
- CDN URLs: Host icons on your own CDN

## Troubleshooting

### Invalid OAuth Credentials
- Verify `CLIENT_ID` and `CLIENT_SECRET` in `.env`
- Check redirect URI matches OAuth app configuration
- Ensure scopes are valid for the provider

### User Info Fetch Fails
- Verify `userInfoUrl` is correct
- Check access token has required scopes
- Ensure user info normalizer handles provider's response format

### OAuth Callback Errors
- Verify `APP_URL` environment variable is correct
- Check OAuth app callback URL configuration
- Ensure HTTPS is used in production

---

**Related:** [Services](services.md) | [Triggers](triggers.md) | [Actions](actions.md)
