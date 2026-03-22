# MobilApp Architecture

## Overview

Flutter-based cross-platform mobile application for Area automation platform. Implements Provider pattern for state management with secure JWT authentication and OAuth 2.0 integration.

## Technology Stack

- **Framework**: Flutter 3.5.3
- **Language**: Dart
- **State Management**: Provider 6.0.0
- **HTTP Client**: http 1.2.0
- **Secure Storage**: flutter_secure_storage 9.0.0
- **OAuth**: flutter_web_auth_2 4.0.0
- **Deep Linking**: app_links 3.5.0
- **Platforms**: Android, iOS

## System Architecture

```mermaid
graph TB
    subgraph "Presentation Layer"
        UI[UI Components]
        Pages[Pages/Screens]
        Components[Reusable Components]
    end

    subgraph "State Management"
        ThemeProvider[ThemeModeProvider]
        GradientProvider[GradientModeProvider]
        FontProvider[FontDysModeProvider]
    end

    subgraph "Service Layer"
        AuthService[AuthService]
        API[HTTP Client]
    end

    subgraph "Storage Layer"
        SecureStorage[Flutter Secure Storage]
    end

    subgraph "External Services"
        Backend[Backend API]
        OAuth[OAuth Providers]
    end

    Pages --> Components
    Pages --> ThemeProvider
    Pages --> GradientProvider
    Pages --> FontProvider
    Pages --> AuthService

    AuthService --> API
    AuthService --> SecureStorage

    API --> Backend
    AuthService --> OAuth

    OAuth --> Backend
    Backend --> SecureStorage
```

## Component Hierarchy

```mermaid
graph LR
    subgraph "Core Pages"
        Home[HomePage]
        Login[LoginPage]
        Register[RegisterPage]
        Profile[ProfilPage]
        Explore[ExplorePage]
    end

    subgraph "Applet Management"
        MyApplets[CommunAppletPage]
        CreateApplet[CreateAppletPage]
    end

    subgraph "Service Management"
        Services[ExploreServicesPage]
        ServiceDetail[CommunServicePage]
        Connections[AllConnectionsPage]
    end

    subgraph "Shared Components"
        NavBar[myBottomNavBar]
        Button[myButton]
        TextField[myTextFieldComponent]
        ServiceCard[myServiceCard]
        AppletCard[myAppletCard]
    end

    Home --> NavBar
    Login --> TextField
    Login --> Button
    Explore --> ServiceCard
    MyApplets --> AppletCard
```

## Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant App
    participant SecureStorage
    participant Backend
    participant OAuthProvider

    alt Email/Password
        User->>App: Credentials
        App->>Backend: POST /auth/login
        Backend-->>App: JWT token
        App->>SecureStorage: Store JWT
        App-->>User: Navigate home
    end

    alt OAuth 2.0
        User->>App: Select provider
        App->>Backend: POST /auth/oauth/login
        Backend-->>App: authUrl
        App->>OAuthProvider: Open browser
        OAuthProvider-->>User: Authorization prompt
        User-->>OAuthProvider: Approve
        OAuthProvider-->>App: area://auth/callback?token=xxx
        App->>SecureStorage: Store JWT
        App-->>User: Navigate home
    end

    alt Authenticated API Call
        App->>SecureStorage: Retrieve JWT
        App->>Backend: Request + Bearer token
        Backend-->>App: Response data
    end
```

## Data Flow

```mermaid
graph TB
    UI[UI Layer] --> State[State Management]
    State --> Service[Service Layer]
    Service --> Cache[Local Cache]
    Service --> Storage[Secure Storage]
    Service --> API[REST API]
```

## Navigation

```mermaid
graph TD
    Root["Root /"]

    Root --> Login["Login /login"]
    Root --> Register["Register /register"]
    Root --> Home["Home /home"]

    Home --> Explore["Explore /explore"]
    Home --> Profile["Profile /profil"]
    Home --> CreateApplet["Create Applet /createAppletPage"]

    Explore --> Services["Services /explore/services"]
    Explore --> Categories["Categories /explore/categories"]

    Profile --> Connections["Connections /all-connections"]

    Services --> ServiceDetail["Service Detail /servicePages/communPage"]
    CreateApplet --> AppletDetail["Applet Detail /appletPages/communPage"]
```

## Directory Structure

```
lib/
├── main.dart                 # Application entry point, MultiProvider setup
├── AuthService/
│   └── authService.dart     # OAuth and JWT authentication
├── componenets/             # Reusable UI components
├── pages/                   # Application screens
│   ├── appletPages/         # Applet management screens
│   ├── explorePages/        # Service discovery screens
│   ├── profilPages/         # User profile screens
│   └── servicePages/        # Service detail screens
├── provider/                # State management
│   ├── themeModeProvider.dart
│   ├── gradientModeProvider.dart
│   └── fontDysModeProvider.dart
├── themes/                  # Light/dark theme definitions
├── utils/                   # Constants and utilities
├── fonts/                   # OpenDyslexic font
└── images/                  # Service icons and assets
```

## State Management

Three global providers using `ChangeNotifier`:

- **ThemeModeProvider**: Light/dark/system theme management
- **GradientModeProvider**: Gradient rendering toggle
- **FontDysModeProvider**: OpenDyslexic font toggle

## Authentication

### Email/Password
- Endpoint: `POST /auth/login`
- Storage: JWT in `flutter_secure_storage` with key `jwt_token`
- Header: `Authorization: Bearer <token>`

### OAuth 2.0
1. Request authUrl: `POST /auth/oauth/login {provider}`
2. Open browser with `flutter_web_auth_2`
3. Provider redirects to `area://auth/callback?token=<jwt>`
4. App intercepts deep link via `app_links`
5. Extract and store JWT

### Deep Link Configuration

**Android** (`AndroidManifest.xml`):
```xml
<intent-filter>
    <data android:scheme="area" />
</intent-filter>
```

**iOS** (`Info.plist`):
```xml
<key>CFBundleURLSchemes</key>
<array><string>area</string></array>
```

## API Endpoints

- `POST /auth/login` - Email/password login
- `POST /auth/oauth/login` - OAuth initialization
- `GET /auth/me` - Current user
- `GET /service/all` - Available services
- `GET /applet/all` - Public applets
- `GET /applet/user` - User applets
- `POST /applet/create` - Create applet
- `GET /event/service/:id` - Service triggers/actions

## Security

- **iOS**: Keychain encryption
- **Android**: EncryptedSharedPreferences
- **Transport**: HTTPS only
- **Authentication**: JWT Bearer tokens (30-day expiration)

## Platform Configuration

### Android
- Min SDK: `flutter.minSdkVersion`
- Target SDK: `flutter.targetSdkVersion`
- NDK: 27.0.12077973
- Permissions: Internet
- Deep linking: area:// scheme

### iOS
- Orientations: Portrait, Landscape (Left/Right)
- Deep linking: area:// URL scheme
- Signing: Per environment

## Docker Build

Multi-stage Dockerfile:
```dockerfile
FROM ghcr.io/cirruslabs/flutter:stable AS builder
RUN flutter build apk --release

FROM scratch
COPY --from=builder /app/build/app/outputs/flutter-apk/app-release.apk /
```

Output: `app-release.apk`

## Supported Services

30+ integrations: Discord, GitHub, GitLab, Spotify, Twitch, Google Suite, Microsoft Office, Notion, Slack, Trello, Withings, Strava, Epic Games, Steam, League of Legends, and others.
