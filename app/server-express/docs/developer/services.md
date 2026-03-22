# Services

A **Service** represents an integration that provides triggers and actions.

## Overview

Services integrate with external platforms (GitHub, Discord, etc.) and can:
- Trigger applets based on events (triggers)
- Perform operations when applets execute (actions)
- Support webhooks for real-time notifications
- Require OAuth authentication or use API keys/tokens

## File Location

```
src/config/providers/{provider-name}/{service-name}/service.json
```

## Field Reference

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique identifier (lowercase, no spaces) |
| `name` | string | Yes | Service name (used for executor loading) |
| `displayName` | string | Yes | Human-readable name for UI |
| `description` | string | Yes | Brief description of service |
| `iconUrl` | string | No | URL to service icon/logo |
| `websiteUrl` | string | No | Official service website |
| `requiresOAuth` | boolean | Yes | Whether service requires OAuth |
| `oauthProvider` | string | Conditional | Provider name (required if requiresOAuth=true) |
| `authorizationUrl` | string | Conditional | OAuth authorization endpoint |
| `tokenUrl` | string | Conditional | OAuth token endpoint |
| `userInfoUrl` | string | Conditional | User info endpoint |
| `defaultScope` | string | Conditional | Default OAuth scopes (comma-separated or array) |
| `supportWebhooks` | boolean | No | Whether service supports webhooks |
| `webhookUrl` | string | Conditional | Webhook endpoint path (required if supportWebhooks=true) |
| `isActive` | boolean | Yes | Whether service is enabled |

## Service Types

### OAuth-Based Services

Services that require users to authenticate via OAuth.

**Use cases:**
- Accessing user's private data (repositories, emails, playlists)
- Performing actions on behalf of the user
- Services with rate limits tied to user accounts

**Examples:** GitHub, Google, Spotify

**Configuration:**
```json
{
  "requiresOAuth": true,
  "oauthProvider": "github",
  "authorizationUrl": "https://github.com/login/oauth/authorize",
  "tokenUrl": "https://github.com/login/oauth/access_token",
  "userInfoUrl": "https://api.github.com/user",
  "defaultScope": "repo,user:email"
}
```

### API Key/Token Services

Services that use bot tokens, API keys, or webhooks instead of OAuth.

**Use cases:**
- Bot-based integrations (Discord bot)
- Public APIs with API keys
- Webhook-only integrations

**Examples:** Discord (bot token), Weather APIs

**Configuration:**
```json
{
  "requiresOAuth": false
}
```

Users provide tokens/keys in action configuration via `parametersSchema`.

### Webhook-Based Services

Services that send real-time notifications via webhooks.

**Use cases:**
- Real-time event notifications
- Push-based triggers (instead of polling)
- Instant applet execution

**Examples:** GitHub webhooks, Stripe webhooks, Twilio webhooks

**Configuration:**
```json
{
  "supportWebhooks": true,
  "webhookUrl": "/webhooks/github"
}
```

## Configuration Examples

### Service Without OAuth (Bot Token)

```json
{
  "id": "discord",
  "name": "discord",
  "displayName": "Discord",
  "description": "Send messages to Discord channels and users",
  "iconUrl": "https://img.icons8.com/?size=100&id=30998&format=png&color=000000",
  "websiteUrl": "https://discord.com",

  "requiresOAuth": false,

  "supportWebhooks": true,
  "webhookUrl": "/webhooks/discord",

  "isActive": true
}
```

### Service With OAuth

```json
{
  "id": "github",
  "name": "github",
  "displayName": "GitHub",
  "description": "Automate your GitHub workflows",
  "iconUrl": "https://cdn.example.com/icons/github.svg",
  "websiteUrl": "https://github.com",

  "requiresOAuth": true,
  "oauthProvider": "github",
  "authorizationUrl": "https://github.com/login/oauth/authorize",
  "tokenUrl": "https://github.com/login/oauth/access_token",
  "userInfoUrl": "https://api.github.com/user",
  "defaultScope": "repo,user:email",

  "supportWebhooks": true,
  "webhookUrl": "/webhooks/github",

  "isActive": true
}
```

## Service Structure

Each service directory contains:

```
src/config/providers/{provider}/{service}/
|-- service.json                # Service configuration
|-- webhook-normalizer.ts       # (Optional) Webhook normalizer
|-- triggers/                   # Trigger events
|   |-- {trigger}.json
|   `-- {trigger}.ts
`-- actions/                    # Action events
    |-- {action}.json
    `-- {action}.ts
```

## Service Naming

### Single-Word Services

Provider and service have the same name:

```
src/config/providers/discord/discord/
src/config/providers/github/github/
```

Service ID: `discord`, `github`

### Multi-Word Services

Service name combines provider and specific service:

```
src/config/providers/google/gmail/
src/config/providers/google/drive/
src/config/providers/google/calendar/
```

Service IDs: `google_gmail`, `google_drive`, `google_calendar`

## OAuth Configuration

### When to Include OAuth in Service

Include OAuth configuration in service.json when:
- Service has different scopes than provider
- Service needs specific OAuth parameters
- Multiple services under one provider need different auth

**Example: Google Calendar with specific scopes**

```json
{
  "id": "google_calendar",
  "name": "google_calendar",
  "displayName": "Google Calendar",
  "description": "Manage your Google Calendar events",

  "requiresOAuth": true,
  "oauthProvider": "google",
  "authorizationUrl": "https://accounts.google.com/o/oauth2/v2/auth",
  "tokenUrl": "https://oauth2.googleapis.com/token",
  "userInfoUrl": "https://www.googleapis.com/oauth2/v2/userinfo",
  "defaultScope": ["openid", "email", "profile", "https://www.googleapis.com/auth/calendar"],

  "isActive": true
}
```

### When to Use Provider OAuth

Use provider-level OAuth when:
- All services under provider use same scopes
- Simpler configuration
- Single OAuth connection works for all services

## Webhook Configuration

### Webhook URL Format

The `webhookUrl` field defines where external services send webhooks:

```json
{
  "webhookUrl": "/webhooks/github"
}
```

Full URL: `https://your-domain.com/webhooks/github`

### Setting Up Webhooks

1. Configure webhook URL in external service (GitHub, Stripe, etc.)
2. Set webhook secret in environment variables (if required)
3. Implement webhook normalizer to parse incoming events
4. System automatically triggers matching applets

## Service Icons

**Icon sources:**
- Icons8: `https://img.icons8.com/?size=100&id={ID}&format=png&color=000000`
- Official Brand Assets: Link to provider's CDN
- Custom Icons: Host on your CDN

## Common Service Patterns

### Simple OAuth Service

```json
{
  "id": "spotify",
  "name": "spotify",
  "displayName": "Spotify",
  "description": "Control your Spotify playback and playlists",
  "iconUrl": "https://storage.googleapis.com/pr-newsroom-wp/1/2018/11/Spotify_Logo_RGB_Green.png",
  "websiteUrl": "https://spotify.com",

  "requiresOAuth": true,
  "oauthProvider": "spotify",
  "authorizationUrl": "https://accounts.spotify.com/authorize",
  "tokenUrl": "https://accounts.spotify.com/api/token",
  "userInfoUrl": "https://api.spotify.com/v1/me",
  "defaultScope": "user-read-email,playlist-modify-public,user-modify-playback-state",

  "isActive": true
}
```

### Bot/API Key Service

```json
{
  "id": "discord",
  "name": "discord",
  "displayName": "Discord",
  "description": "Send messages and manage Discord servers",
  "iconUrl": "https://img.icons8.com/?size=100&id=30998&format=png&color=000000",
  "websiteUrl": "https://discord.com",

  "requiresOAuth": false,

  "isActive": true
}
```

### OAuth + Webhook Service

```json
{
  "id": "github",
  "name": "github",
  "displayName": "GitHub",
  "description": "Automate your GitHub workflows",
  "iconUrl": "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png",
  "websiteUrl": "https://github.com",

  "requiresOAuth": true,
  "oauthProvider": "github",
  "authorizationUrl": "https://github.com/login/oauth/authorize",
  "tokenUrl": "https://github.com/login/oauth/access_token",
  "userInfoUrl": "https://api.github.com/user",
  "defaultScope": "repo,user:email",

  "supportWebhooks": true,
  "webhookUrl": "/webhooks/github",

  "isActive": true
}
```

### Multiple Services Under One Provider

```
src/config/providers/google/
|-- provider.json
|-- oauth-userinfo-normalizer.ts
|-- gmail/
|   `-- service.json
|-- drive/
|   `-- service.json
`-- calendar/
    `-- service.json
```

**Gmail Service:**
```json
{
  "id": "google_gmail",
  "name": "google_gmail",
  "displayName": "Gmail",
  "description": "Manage your Gmail emails"
}
```

## Activating/Deactivating Services

Control service availability with `isActive` field:

```json
{"isActive": true}   // Service visible and usable
{"isActive": false}  // Service hidden from users
```

**Use cases:**
- Temporarily disable broken integrations
- Beta test new services
- Sunset deprecated services

## Best Practices

### Clear Descriptions

**Good:**
- "Send messages to Discord channels and users"
- "Automate your GitHub workflows with push, PR, and issue triggers"

**Avoid:**
- "Discord integration" (too vague)
- "This service allows you to integrate with GitHub..." (too wordy)

### Website URLs

Link to official service documentation or homepage:

```json
{
  "websiteUrl": "https://discord.com",
  "websiteUrl": "https://github.com",
  "websiteUrl": "https://developers.google.com/gmail/api"
}
```

## Troubleshooting

### Service Not Loading
- Check `isActive` is `true`
- Verify service.json syntax is valid
- Ensure service name matches directory name

### OAuth Not Working
- Verify OAuth provider exists and is active
- Check scopes are valid for the provider
- Ensure OAuth credentials are in environment variables

### Webhooks Not Receiving Events
- Verify `supportWebhooks` is `true`
- Check webhook URL is accessible from internet
- Verify webhook secret/signature validation (if required)
- Check webhook normalizer is implemented

---

**Related:** [Providers](providers.md) | [Triggers](triggers.md) | [Actions](actions.md)
