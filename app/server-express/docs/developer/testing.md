# Testing Guide

## How to Run Tests

### Using area.sh

```bash
# Run all tests
./area.sh test
```

That's it! The script automatically:
- Sets up the test database
- Runs all migrations
- Executes the full test suite
- Cleans up afterwards

## What We Test

### Authentication & Security (63 tests)
- **Email Verification** (43 tests)
  - Code generation and validation
  - Email delivery (verification codes, account linking)
  - Token expiry (10-minute timeout)
  - Controller endpoints (send code, validate code)

- **OAuth & Session** (20 tests)
  - CSRF state management
  - JWT session tokens
  - Password hashing and validation

### Core Execution Engine (113 tests)
- **Variable Replacement** (52 tests)
  - `{{trigger.field}}`, `{{config.value}}`, `{{action.0.result}}`
  - Nested paths, type coercion, edge cases

- **Condition Evaluation** (60 tests)
  - Operators: equals, contains, greater_than, less_than
  - AND/OR logic, case sensitivity

- **Dynamic Executor** (1 test)
  - Loading compiled actions/triggers from dist/

### AREA Services (75 tests)
- **Applet Management** (18 tests)
  - Create, update, delete applets
  - Security and ownership checks

- **Prebuilt Templates** (24 tests)
  - Template instantiation
  - Connection mapping, variable resolution

- **Integration Workflows** (18 tests)
  - End-to-end: Spotify -> Discord -> Twitter
  - Multi-step with variable chaining

### Provider Actions (134 tests)
- Discord (27 tests) - Send message, DM, add role, create channel
- Slack (26 tests) - Send message, add reaction, create channel
- Linear (27 tests) - Create/update issue, add comment
- GitHub (20 tests) - Create issue, add comment
- Notion (19 tests) - Create/update pages
- Dropbox (29 tests) - Upload, create folder, share, move
- Figma (19 tests) - Add comment, get file info

### Provider Triggers (46 tests)
- Spotify (26 tests) - New saved track, new playlist
- Twitch (24 tests) - Stream goes live, new follower
- Reddit (13 tests) - New post in subreddit
- GitHub (3 tests) - Issue assignment

### Webhooks (40 tests)
- GitHub webhook normalization (push, PR, issues)
- Dynamic normalizer loading and caching

### OAuth Providers (26 tests)
- User info normalization for 18 providers:
  - Discord, GitHub, Google, Spotify, Twitch, Notion
  - Microsoft, Slack, Reddit, Linear, Figma, GitLab
  - Dropbox, Trello, Todoist, Battle.net, itch.io, Roblox
  - Riot Games, Strava, Withings

### Repositories & Services (75 tests)
- User, applet, OAuth connection repositories
- Service management, event handling
- Controllers and middleware
