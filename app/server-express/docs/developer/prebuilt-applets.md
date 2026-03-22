# PrebuiltApplets

A **PrebuiltApplet** is a pre-configured automation template that users can enable with minimal configuration.

## Overview

PrebuiltApplets combine triggers and actions into ready-to-use workflows. They:
- Provide templates for common automation scenarios
- Allow user customization through configuration parameters
- Can be enabled with just a few clicks
- Support multiple triggers and actions in sequence

## File Location

```
src/config/applets/{applet-name}.json
```

## Field Reference

### Top-Level Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique identifier (snake_case) |
| `name` | string | Yes | Applet name (usually matches id) |
| `displayName` | string | Yes | Human-readable name for UI |
| `description` | string | Yes | What the applet does |
| `iconUrl` | string | No | URL to applet icon/logo |
| `category` | string | No | Category (Development, Productivity, Social, etc.) |
| `tags` | string[] | No | Tags for search and filtering |
| `author` | string | No | "official" or user ID |
| `isPublic` | boolean | Yes | Whether publicly available |
| `isActive` | boolean | Yes | Whether enabled |
| `requiredServices` | string[] | Yes | Services needing OAuth (can be empty) |
| `configurationTemplate` | object | No | User-configurable parameters |
| `steps` | array | Yes | Array of trigger and action steps |
| `examples` | array | No | Example configurations |

### Configuration Template

Same format as parameter schema in triggers/actions:

```json
{
  "configurationTemplate": {
    "fieldName": {
      "type": "string|number|boolean|select|multiselect|date|json",
      "label": "User-facing label",
      "description": "Helpful description",
      "required": true|false,
      "placeholder": "Example value",
      "options": [...]  // For select/multiselect
    }
  }
}
```

### Steps Array

Each step represents a trigger or action:

```json
{
  "steps": [
    {
      "type": "trigger|action",
      "eventId": "service_event_name",
      "serviceId": "service_id",
      "configuration": {
        "param1": "{{config.field}}",
        "param2": "{{trigger.field}}"
      },
      "timing": {
        "type": "immediate|delay|schedule|specific_date",
        "value": "..."  // For delay, schedule, specific_date
      }
    }
  ]
}
```

### Timing Options

| Type | Description | Example |
|------|-------------|---------|
| `immediate` | Execute immediately | `{"type": "immediate"}` |
| `delay` | Delay in seconds | `{"type": "delay", "value": "300"}` |
| `schedule` | Cron expression | `{"type": "schedule", "value": "0 9 * * 1"}` |
| `specific_date` | ISO date string | `{"type": "specific_date", "value": "{{trigger.eventDate}}"}` |

## Variable System

PrebuiltApplets support three types of variables:

### 1. Config Variables

Reference user-provided configuration:
```
{{config.fieldName}}
```

### 2. Trigger Variables

Reference data from trigger:
```
{{trigger.fieldName}}
```

### 3. Action Variables

Reference output from previous actions (step index is 0-based, trigger at index 0):
```
{{action.stepIndex.fieldName}}
```

## Configuration Examples

### Simple Applet (One Trigger, One Action)

```json
{
  "id": "github_push_to_discord_dm",
  "name": "github_push_to_discord_dm",
  "displayName": "Discord DM notification on GitHub push",
  "description": "Receive Discord DM when someone pushes to your repository",

  "category": "Development",
  "tags": ["github", "discord", "notification", "push"],

  "author": "official",
  "isPublic": true,
  "isActive": true,

  "requiredServices": [],

  "configurationTemplate": {
    "repository": {
      "type": "string",
      "label": "GitHub Repository",
      "required": true,
      "placeholder": "octocat/Hello-World"
    },
    "discordBotToken": {
      "type": "string",
      "label": "Discord Bot Token",
      "required": true
    },
    "discordUserId": {
      "type": "string",
      "label": "Your Discord User ID",
      "required": true
    }
  },

  "steps": [
    {
      "type": "trigger",
      "eventId": "github_new_push",
      "serviceId": "github",
      "configuration": {
        "repository": "{{config.repository}}"
      },
      "timing": {"type": "immediate"}
    },
    {
      "type": "action",
      "eventId": "discord_send_dm",
      "serviceId": "discord",
      "configuration": {
        "botToken": "{{config.discordBotToken}}",
        "userId": "{{config.discordUserId}}",
        "message": "GitHub Push Alert!\nRepository: {{trigger.repository}}\nBranch: {{trigger.branch}}\nCommits: {{trigger.commits}}\nPusher: {{trigger.pusher}}"
      },
      "timing": {"type": "immediate"}
    }
  ],

  "examples": [
    {
      "title": "Production deployment alert",
      "description": "Get DM when code is pushed to production",
      "configuration": {
        "repository": "mycompany/api",
        "discordBotToken": "YOUR_BOT_TOKEN",
        "discordUserId": "YOUR_USER_ID"
      }
    }
  ]
}
```

### Multi-Action Applet

```json
{
  "id": "github_issue_multi_notify",
  "name": "github_issue_multi_notify",
  "displayName": "Multi-channel GitHub issue notification",
  "description": "Send GitHub issue notifications to Discord, Slack, and Email",

  "category": "Development",
  "tags": ["github", "issue", "notification", "multi-channel"],

  "author": "official",
  "isPublic": true,
  "isActive": true,

  "requiredServices": ["google_gmail"],

  "configurationTemplate": {
    "repository": {
      "type": "string",
      "label": "GitHub Repository",
      "required": true
    },
    "discordWebhookUrl": {
      "type": "string",
      "label": "Discord Webhook URL",
      "required": true
    },
    "slackWebhookUrl": {
      "type": "string",
      "label": "Slack Webhook URL",
      "required": true
    },
    "emailRecipient": {
      "type": "string",
      "label": "Email Recipient",
      "required": true
    }
  },

  "steps": [
    {
      "type": "trigger",
      "eventId": "github_new_issue",
      "serviceId": "github",
      "configuration": {"repository": "{{config.repository}}"},
      "timing": {"type": "immediate"}
    },
    {
      "type": "action",
      "eventId": "discord_send_webhook",
      "serviceId": "discord",
      "configuration": {
        "webhookUrl": "{{config.discordWebhookUrl}}",
        "message": "New Issue #{{trigger.number}}: {{trigger.title}}"
      },
      "timing": {"type": "immediate"}
    },
    {
      "type": "action",
      "eventId": "slack_send_message",
      "serviceId": "slack",
      "configuration": {
        "webhookUrl": "{{config.slackWebhookUrl}}",
        "message": "New Issue #{{trigger.number}}: {{trigger.title}}"
      },
      "timing": {"type": "immediate"}
    },
    {
      "type": "action",
      "eventId": "gmail_send_email",
      "serviceId": "google_gmail",
      "configuration": {
        "to": "{{config.emailRecipient}}",
        "subject": "New GitHub Issue: {{trigger.title}}",
        "body": "Issue #{{trigger.number}} created\n\n{{trigger.body}}\n\nView: {{trigger.url}}"
      },
      "timing": {"type": "immediate"}
    }
  ]
}
```

### Action Chain with Data Flow

```json
{
  "id": "github_issue_to_trello",
  "name": "github_issue_to_trello",
  "displayName": "Create Trello card from GitHub issue",
  "description": "Automatically create Trello cards for new GitHub issues",

  "category": "Development",
  "tags": ["github", "trello", "automation"],

  "requiredServices": ["trello"],

  "steps": [
    {
      "type": "trigger",
      "eventId": "github_new_issue",
      "serviceId": "github",
      "configuration": {"repository": "{{config.repository}}"}
    },
    {
      "type": "action",
      "eventId": "trello_create_card",
      "serviceId": "trello",
      "configuration": {
        "boardId": "{{config.boardId}}",
        "title": "{{trigger.title}}"
      }
      // Outputs: cardId, cardUrl
    },
    {
      "type": "action",
      "eventId": "discord_send_webhook",
      "serviceId": "discord",
      "configuration": {
        "webhookUrl": "{{config.webhookUrl}}",
        "message": "Created Trello card: {{action.1.cardUrl}}"
      }
    }
  ]
}
```

## Categories

Organize applets into logical categories:

| Category | Use For |
|----------|---------|
| `Development` | Code, CI/CD, repositories |
| `Productivity` | Calendar, tasks, reminders |
| `Social Media` | Twitter, Instagram, LinkedIn |
| `Communication` | Discord, Slack, email |
| `Finance` | Payments, invoices, expenses |
| `Marketing` | Analytics, campaigns, content |
| `Monitoring` | Alerts, logs, uptime |
| `Entertainment` | Music, video, gaming |

## Tags

Use tags for better discoverability:

**Best practices:**
- Include service names: `github`, `discord`, `gmail`
- Include action types: `notification`, `create`, `update`
- Include use cases: `deployment`, `reminder`, `alert`
- Keep lowercase and hyphen-separated

**Example:**
```json
{"tags": ["github", "discord", "notification", "push", "deployment"]}
```

## Required Services

List services needing OAuth connections:

```json
{"requiredServices": ["google_gmail", "github"]}
```

**When a service requires OAuth:**
- User must connect OAuth before enabling applet
- System validates connection exists
- Shows "Connect {Service}" button in UI

**Empty array if no OAuth needed:**
```json
{"requiredServices": []}
```

## Examples Section

Provide real-world configuration examples:

```json
{
  "examples": [
    {
      "title": "Production deployment notifications",
      "description": "Get notified when code is deployed to production",
      "configuration": {
        "repository": "company/api",
        "branch": "production",
        "webhookUrl": "https://discord.com/api/webhooks/..."
      }
    }
  ]
}
```

## Common Patterns

### Service-to-Notification

Monitor one service and send notifications:

```json
{
  "steps": [
    {"type": "trigger", "eventId": "{service}_event"},
    {"type": "action", "eventId": "discord_send_webhook"}
  ]
}
```

### Cross-Service Automation

Trigger from one service, act on another:

```json
{
  "steps": [
    {"type": "trigger", "eventId": "github_new_issue"},
    {"type": "action", "eventId": "trello_create_card"}
  ]
}
```

### Multi-Channel Notification

Send notifications to multiple platforms:

```json
{
  "steps": [
    {"type": "trigger", "eventId": "service_event"},
    {"type": "action", "eventId": "discord_send_webhook"},
    {"type": "action", "eventId": "slack_send_message"},
    {"type": "action", "eventId": "gmail_send_email"}
  ]
}
```

## User Experience Flow

When a user enables a PrebuiltApplet:

1. **Browse**: User finds applet in marketplace
2. **Preview**: User sees description, steps, examples
3. **Configure**: User fills in configuration template
4. **Connect**: User connects required OAuth services
5. **Enable**: Applet is created and activated
6. **Monitor**: User sees execution history

## Best Practices

**Clear naming:**
- Good: "Discord DM notification on GitHub push"
- Good: "Create Trello card from GitHub issue"
- Bad: "GitHub to Discord" (too vague)
- Bad: "Notification automation system" (too generic)

**Minimal configuration:**
- Only ask for essential parameters
- Don't add unnecessary options
- Use clear labels and descriptions

**Helpful descriptions:**
- Good: "Receive Discord DM when someone pushes to your repository"
- Bad: "GitHub and Discord integration"

**Provide examples:**
- Show real-world use cases
- Include realistic configuration values
- Explain the purpose

**Appropriate categories and tags:**
- Make applets easy to find
- Use consistent categorization
- Include relevant search terms

## Troubleshooting

### Applet Not Appearing
- Check `isActive` is `true`
- Verify `isPublic` is `true`
- Ensure JSON syntax valid
- Check applet ID is unique

### Configuration Not Working
- Verify variable syntax: `{{config.field}}` not `{config.field}`
- Check field names match configuration template
- Ensure required fields marked correctly

### Steps Not Executing
- Verify event IDs exist and are active
- Check service IDs are correct
- Ensure configuration variables reference valid fields
- Check timing configuration

### OAuth Connection Issues
- Verify all services listed in `requiredServices`
- Check service IDs match provider configuration
- Ensure OAuth providers are active

---

**Related:** [Triggers](triggers.md) | [Actions](actions.md) | [Services](services.md)
