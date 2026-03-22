# Developer Guide

How to create integrations for AREA.

## What You Can Build

- **Providers** - OAuth authentication for third-party services
- **Services** - Integrations (GitHub, Discord, Spotify, etc.)
- **Triggers** - Events that start applets ("new GitHub push")
- **Actions** - Operations to perform ("send Discord message")
- **PrebuiltApplets** - Pre-configured automation templates

## File Structure

```
src/config/providers/{provider}/
|-- provider.json                       # OAuth config
|-- oauth-userinfo-normalizer.ts        # Normalize user data
`-- {service}/
    |-- service.json                    # Service config
    |-- webhook-normalizer.ts           # (Optional) Webhook handler
    |-- triggers/
    |   |-- {name}.json                 # Trigger config
    |   `-- {name}.ts                   # Trigger executor
    `-- actions/
        |-- {name}.json                 # Action config
        `-- {name}.ts                   # Action executor
```

## Naming Rules

- **JSON IDs**: `snake_case` -> `github_new_push`
- **File names**: `kebab-case` -> `new-push.json`, `new-push.ts`
- **Display names**: Human-readable -> "New push to repository"

## Quick Start

**Example:** Notify via Discord when GitHub push happens

1. Create GitHub provider with OAuth
2. Add GitHub service
3. Add `new_push` trigger
4. Create Discord provider
5. Add Discord service
6. Add `send_dm` action
7. Create prebuilt applet combining them

## Variables

Use dynamic data in action configs:

```json
{
  "message": "{{trigger.pusher}} pushed to {{trigger.repo}}"
}
```

**Variable types:**
- `{{config.field}}` - User settings
- `{{trigger.field}}` - Trigger data
- `{{action.0.field}}` - Previous action results

## Parameter Types

**Input (parametersSchema):**
- `string` - Text
- `number` - Numeric
- `boolean` - True/false
- `date` - Date picker
- `select` - Dropdown
- `multiselect` - Multiple choice
- `json` - JSON object

**Output (outputSchema):**
- `string`, `number`, `boolean` - Simple types
- `date` - Timestamp
- `object` - Complex data
- `array` - Lists

## Documentation

1. **[Providers](providers.md)** - OAuth authentication
2. **[Services](services.md)** - Service integrations
3. **[Triggers](triggers.md)** - Event monitoring
4. **[Actions](actions.md)** - Operations
5. **[PrebuiltApplets](prebuilt-applets.md)** - Templates
6. **[Testing](testing.md)** - Run tests
