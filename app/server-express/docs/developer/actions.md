# Actions

An **Action** is an operation performed when a trigger fires.

## Overview

Actions execute when applets are triggered. They can:
- Send messages or notifications
- Create, update, or delete data
- Call external APIs
- Perform calculations or transformations
- Chain together for complex workflows

## File Location

```
src/config/providers/{provider}/{service}/actions/{action-name}.json
```

## Field Reference

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique ID (format: `{service}_{action_name}`) |
| `serviceId` | string | Yes | Service this action belongs to |
| `name` | string | Yes | Action name (snake_case, for executor loading) |
| `displayName` | string | Yes | Human-readable name for UI |
| `description` | string | Yes | What the action does |
| `type` | string | Yes | Must be "ACTION" |
| `iconUrl` | string | No | URL to action icon |
| `parametersSchema` | object | Yes | User-configurable parameters |
| `inputFields` | array | No | Data fields from trigger |
| `outputFields` | array | No | Data fields for action chaining |
| `requiresConnection` | boolean | Yes | Whether action needs OAuth connection |
| `isActive` | boolean | Yes | Whether action is enabled |

## Parameter Schema

Define user-configurable parameters that control action behavior.

### Parameter Types

| Type | Description | Example |
|------|-------------|---------|
| `string` | Text input | Message content |
| `number` | Numeric input | Quantity |
| `boolean` | Checkbox | Send notification |
| `select` | Dropdown | Priority level |
| `multiselect` | Multiple choice | Labels |
| `date` | Date picker | Due date |
| `json` | JSON object | Metadata |

### Parameter Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | string | Yes | Input type |
| `label` | string | Yes | User-facing label |
| `description` | string | Yes | Helpful description |
| `required` | boolean | Yes | Whether mandatory |
| `placeholder` | string | No | Placeholder text showing example/format |
| `options` | array | Conditional | Options for select/multiselect types |

### Parameter Examples

**String with variables:**
```json
{
  "message": {
    "type": "string",
    "label": "Message",
    "description": "The message to send (supports variables)",
    "required": true,
    "placeholder": "Alert: {{trigger.repository}}"
  }
}
```

**Select dropdown:**
```json
{
  "priority": {
    "type": "select",
    "label": "Priority",
    "required": true,
    "options": [
      {"label": "Low", "value": "low"},
      {"label": "High", "value": "high"},
      {"label": "Critical", "value": "critical"}
    ]
  }
}
```

## Input Fields

Document which trigger data fields this action can use.

**Purpose:**
- Show users available trigger data
- Auto-suggest variables in UI
- Document expected data format

**Example:**
```json
{
  "inputFields": [
    {"key": "repository", "type": "string", "label": "Repository name"},
    {"key": "pusher", "type": "string", "label": "User who pushed"},
    {"key": "commits", "type": "number", "label": "Number of commits"}
  ]
}
```

**Usage:**
```json
{
  "message": "{{trigger.repository}} received {{trigger.commits}} commits from {{trigger.pusher}}"
}
```

## Output Fields

Define data that this action outputs for use in subsequent actions.

**Purpose:**
- Enable action chaining
- Pass data between actions
- Document action results

**Example:**
```json
{
  "outputFields": [
    {"key": "success", "type": "boolean", "label": "Whether action succeeded"},
    {"key": "messageId", "type": "string", "label": "ID of created message"},
    {"key": "url", "type": "string", "label": "URL to created resource"}
  ]
}
```

**Chaining actions:**
```json
{
  "steps": [
    {
      "type": "action",
      "eventId": "github_create_issue"
      // Outputs: issueNumber, issueUrl
    },
    {
      "type": "action",
      "eventId": "discord_send_webhook",
      "configuration": {
        "message": "Created issue: {{action.0.issueUrl}}"
      }
    }
  ]
}
```

## Variable System

Actions support dynamic variables replaced at execution time.

### Variable Types

**Config variables** - Reference user-configured parameters:
```
{{config.fieldName}}
```

**Trigger variables** - Reference data from trigger:
```
{{trigger.fieldName}}
```

**Action variables** - Reference output from previous actions:
```
{{action.stepIndex.fieldName}}
```

### Variable Examples

**Simple:**
```json
{"message": "Hello {{trigger.username}}"}
// Result: "Hello john_doe"
```

**Multiple:**
```json
{"message": "{{trigger.pusher}} pushed {{trigger.commits}} commits to {{trigger.repository}}"}
// Result: "john_doe pushed 3 commits to octocat/Hello-World"
```

**Nested in JSON:**
```json
{
  "metadata": {
    "source": "{{trigger.repository}}",
    "timestamp": "{{trigger.pushedAt}}"
  }
}
```

## Connection Requirements

### OAuth Connection Required

```json
{"requiresConnection": true}
```

**When to use:**
- Action needs to access user's account
- API requires authenticated requests
- Operations on behalf of the user

**Examples:** Create GitHub issue, Send Gmail email, Post to Twitter

### No Connection Required

```json
{"requiresConnection": false}
```

**When to use:**
- Action uses user-provided tokens/keys
- Public API calls
- Webhook-based actions

**Examples:** Discord webhook, Discord bot DM, Public APIs

## Configuration Examples

### Simple Notification Action

```json
{
  "id": "discord_send_dm",
  "serviceId": "discord",
  "name": "send_dm",
  "displayName": "Send Direct Message",
  "description": "Send a DM to a Discord user via bot",
  "type": "ACTION",

  "parametersSchema": {
    "botToken": {
      "type": "string",
      "label": "Bot Token",
      "required": true,
      "placeholder": "MTk4NjIyNDgzNDcxOTI1MjQ4..."
    },
    "userId": {
      "type": "string",
      "label": "User ID",
      "required": true,
      "placeholder": "123456789012345678"
    },
    "message": {
      "type": "string",
      "label": "Message",
      "required": true,
      "placeholder": "Alert: {{trigger.repository}}"
    }
  },

  "inputFields": [
    {"key": "repository", "type": "string", "label": "Repository"}
  ],

  "outputFields": [
    {"key": "success", "type": "boolean", "label": "Success"},
    {"key": "messageId", "type": "string", "label": "Message ID"}
  ],

  "requiresConnection": false,
  "isActive": true
}
```

### OAuth-Based Action

```json
{
  "id": "github_create_issue",
  "serviceId": "github",
  "name": "create_issue",
  "displayName": "Create issue",
  "description": "Create a new issue in a GitHub repository",
  "type": "ACTION",

  "parametersSchema": {
    "repository": {
      "type": "string",
      "label": "Repository",
      "required": true,
      "placeholder": "octocat/Hello-World"
    },
    "title": {
      "type": "string",
      "label": "Issue title",
      "required": true,
      "placeholder": "Bug: {{trigger.errorType}}"
    },
    "body": {
      "type": "string",
      "label": "Issue body",
      "required": false,
      "placeholder": "Error: {{trigger.errorMessage}}"
    }
  },

  "outputFields": [
    {"key": "issueNumber", "type": "number", "label": "Issue number"},
    {"key": "issueUrl", "type": "string", "label": "Issue URL"}
  ],

  "requiresConnection": true,
  "isActive": true
}
```

## Best Practices

**Clear action names:**
- Good: `send_message`, `create_issue`, `update_status`
- Bad: `message`, `issue`, `status`

**Helpful descriptions:**
- Good: "Send a direct message to a Discord user via bot"
- Good: "Create a new issue in a GitHub repository"
- Bad: "Discord DM" (too brief)
- Bad: "This action allows you to send messages..." (too wordy)

**Variable-friendly placeholders:**
```json
{"placeholder": "New push to {{trigger.repository}} by {{trigger.pusher}}"}
```

**Output useful data:**
```json
{
  "outputFields": [
    {"key": "id", "type": "string", "label": "Resource ID"},
    {"key": "url", "type": "string", "label": "Resource URL"},
    {"key": "createdAt", "type": "date", "label": "Creation timestamp"}
  ]
}
```

## Troubleshooting

### Action Not Executing
- Verify action executor file exists
- Check all required parameters configured
- Ensure OAuth connection valid (if required)
- Check execution logs for errors

### Variables Not Replacing
- Verify trigger outputs the field
- Check syntax: `{{trigger.field}}` not `{trigger.field}`
- Ensure field names match exactly (case-sensitive)

### OAuth Errors
- Verify connection has required scopes
- Check access token hasn't expired
- Ensure API endpoints correct
- Review API rate limits

---

**Related:** [Triggers](triggers.md) | [Services](services.md) | [PrebuiltApplets](prebuilt-applets.md)
