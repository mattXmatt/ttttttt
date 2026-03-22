# Triggers

A **Trigger** is an event that starts an applet execution.

## Overview

Triggers monitor external services for events and start workflows when conditions are met. They operate in two modes:
- **Webhook-based**: Real-time notifications from external services
- **Polling-based**: Periodic checks for new events

## File Location

```
src/config/providers/{provider}/{service}/triggers/{trigger-name}.json
```

## Field Reference

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique ID (format: `{service}_{trigger_name}`) |
| `serviceId` | string | Yes | Service this trigger belongs to |
| `name` | string | Yes | Trigger name (snake_case, for executor loading) |
| `displayName` | string | Yes | Human-readable name for UI |
| `description` | string | Yes | When this trigger fires |
| `type` | string | Yes | Must be "TRIGGER" |
| `iconUrl` | string | No | URL to trigger icon |
| `webhookPath` | string | Conditional | Webhook path (for webhook triggers) |
| `pollInterval` | number | Conditional | Polling interval in seconds (for polling triggers) |
| `parametersSchema` | object | No | User-configurable parameters |
| `outputFields` | array | Yes | Data fields provided to actions |
| `requiresConnection` | boolean | Yes | Whether trigger needs OAuth connection |
| `isActive` | boolean | Yes | Whether trigger is enabled |

## Trigger Types

### Webhook-Based Triggers

Receive real-time notifications from external services.

**Characteristics:**
- Instant execution when event occurs
- No polling overhead
- Requires public webhook endpoint
- Service must support webhooks

**Configuration:**
```json
{
  "webhookPath": "/webhooks/github/push"
}
```

**Use cases:** GitHub push/PR/issues, Stripe payments, Twilio SMS/calls

### Polling-Based Triggers

Periodically check for new events.

**Characteristics:**
- Configurable check interval
- Works without webhook support
- May have slight delay
- Requires OAuth/API access

**Configuration:**
```json
{
  "pollInterval": 300  // Check every 5 minutes
}
```

**Poll intervals:**
- Fast: 60s (high API usage)
- Normal: 300s (5 min)
- Slow: 900s (15 min)
- Very slow: 3600s (1 hour)

## Parameter Schema

Define user-configurable parameters for the trigger.

### Parameter Types

| Type | Description | Example |
|------|-------------|---------|
| `string` | Text input | Repository name |
| `number` | Numeric input | Threshold value |
| `boolean` | Checkbox | Include private repos |
| `select` | Dropdown | Priority level |
| `multiselect` | Multiple choice | Event types |
| `date` | Date picker | Start date |

### Parameter Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `type` | string | Yes | Input type |
| `label` | string | Yes | User-facing label |
| `description` | string | Yes | Helpful description/hint |
| `required` | boolean | Yes | Whether mandatory |
| `placeholder` | string | No | Placeholder text |
| `options` | array | Conditional | Options for select/multiselect |

### Parameter Examples

**String:**
```json
{
  "repository": {
    "type": "string",
    "label": "Repository",
    "description": "Repository name (owner/repo)",
    "required": true,
    "placeholder": "octocat/Hello-World"
  }
}
```

**Select:**
```json
{
  "priority": {
    "type": "select",
    "label": "Priority level",
    "required": false,
    "options": [
      {"label": "All", "value": "all"},
      {"label": "High", "value": "high"},
      {"label": "Low", "value": "low"}
    ]
  }
}
```

## Output Fields

Define data fields that the trigger provides to actions.

### Output Field Types

| Type | Description | Example |
|------|-------------|---------|
| `string` | Text | Repository name |
| `number` | Numeric | Commit count |
| `boolean` | True/false | Is public repo |
| `date` | Timestamp | Push timestamp |
| `array` | List | Commit list |
| `object` | Complex data | Metadata object |

### Output Field Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `key` | string | Yes | Field identifier (used in `{{trigger.key}}`) |
| `type` | string | Yes | Data type |
| `label` | string | Yes | Human-readable label |
| `example` | any | No | Example value |

### Output Field Example

```json
{
  "outputFields": [
    {
      "key": "repository",
      "type": "string",
      "label": "Repository name",
      "example": "octocat/Hello-World"
    },
    {
      "key": "commits",
      "type": "number",
      "label": "Number of commits",
      "example": 3
    }
  ]
}
```

## Using Trigger Data

Actions reference trigger output fields using variables:

**Trigger output:**
```json
{
  "repository": "octocat/Hello-World",
  "branch": "main",
  "pusher": "john_doe"
}
```

**Action configuration:**
```json
{
  "message": "New push to {{trigger.repository}} on {{trigger.branch}} by {{trigger.pusher}}"
}
```

**Result:**
```
"New push to octocat/Hello-World on main by john_doe"
```

## Connection Requirements

### OAuth Connection Required

```json
{"requiresConnection": true}
```

**When to use:**
- Trigger needs user's private data
- API requires authenticated requests
- Rate limits tied to user accounts

**Examples:** GitHub private repos, Gmail emails, Spotify playlists

### No Connection Required

```json
{"requiresConnection": false}
```

**When to use:**
- Webhook-based triggers with no API calls
- Public data access
- Triggers configured with manual tokens

**Examples:** Public webhook receivers, RSS feeds, public APIs

## Configuration Examples

### Webhook Trigger

```json
{
  "id": "github_new_push",
  "serviceId": "github",
  "name": "new_push",
  "displayName": "New push to repository",
  "description": "Triggers when code is pushed to a repository",
  "type": "TRIGGER",

  "webhookPath": "/webhooks/github/push",

  "parametersSchema": {
    "repository": {
      "type": "string",
      "label": "Repository (optional)",
      "required": false,
      "placeholder": "octocat/Hello-World"
    },
    "branch": {
      "type": "string",
      "label": "Branch (optional)",
      "required": false,
      "placeholder": "main"
    }
  },

  "outputFields": [
    {"key": "repository", "type": "string", "label": "Repository"},
    {"key": "branch", "type": "string", "label": "Branch"},
    {"key": "commits", "type": "number", "label": "Commit count"},
    {"key": "pusher", "type": "string", "label": "Pusher name"}
  ],

  "requiresConnection": false,
  "isActive": true
}
```

### Polling Trigger

```json
{
  "id": "gmail_new_email",
  "serviceId": "google_gmail",
  "name": "new_email",
  "displayName": "New email received",
  "description": "Triggers when you receive a new email",
  "type": "TRIGGER",

  "pollInterval": 60,

  "parametersSchema": {
    "labelFilter": {
      "type": "string",
      "label": "Label filter",
      "required": false,
      "placeholder": "INBOX"
    }
  },

  "outputFields": [
    {"key": "subject", "type": "string", "label": "Email subject"},
    {"key": "from", "type": "string", "label": "Sender email"},
    {"key": "snippet", "type": "string", "label": "Email preview"}
  ],

  "requiresConnection": true,
  "isActive": true
}
```

## Best Practices

**Clear descriptions:**
- Good: "Triggers when code is pushed to a repository"
- Good: "Triggers 15 minutes before a calendar event starts"
- Bad: "GitHub push event" (too vague)
- Bad: "This trigger monitors your repositories..." (too wordy)

**Helpful parameters:**
- Provide filters and options for customization
- Use clear labels and descriptions
- Include helpful placeholders

**Complete output fields:**
- Include all relevant data actions might need
- Use realistic examples
- Match field names exactly (case-sensitive)

## Troubleshooting

### Webhook Trigger Not Firing
- Verify webhook configured in external service
- Check webhook URL publicly accessible
- Ensure webhook normalizer implemented
- Check webhook signature/secret validation

### Polling Trigger Not Checking
- Verify `pollInterval` is set
- Check OAuth connection valid
- Ensure trigger executor implemented
- Check for API rate limiting

### Trigger Fires Too Often
- Implement proper state tracking in executor
- Use `lastCheckedAt` timestamp
- Filter duplicate events
- Increase `pollInterval` if needed

---

**Related:** [Services](services.md) | [Actions](actions.md) | [PrebuiltApplets](prebuilt-applets.md)
