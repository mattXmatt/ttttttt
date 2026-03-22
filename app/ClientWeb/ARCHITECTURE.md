# ClientWeb Architecture

## Overview

React-based web application built with TypeScript and Vite. Implements Context API for state management with session-based authentication.

## Technology Stack

- **Framework**: React 19.1.1
- **Language**: TypeScript 5.8.3
- **Build Tool**: Vite 7.1.7
- **Routing**: React Router DOM 7.8.2
- **State Management**: Context API
- **HTTP Client**: Axios 1.12.2
- **Animation**: Framer Motion 12.23.21
- **Icons**: Lucide React 0.552.0

## System Architecture

```mermaid
graph TB
    subgraph "Presentation"
        Pages[Pages]
        Components[Components]
        Router[React Router]
    end

    subgraph "State"
        AuthContext[AuthContext]
        LocalState[Local State]
    end

    subgraph "API Layer"
        API[Axios Instance]
        ServiceDefs[Service Definitions]
    end

    subgraph "External"
        BackendAPI[Express API]
        OAuth[OAuth Providers]
    end

    Router --> Pages
    Pages --> Components
    Pages --> AuthContext
    Pages --> LocalState
    Pages --> API

    AuthContext --> API
    API --> BackendAPI
    BackendAPI --> OAuth
```

## Application Bootstrap

```mermaid
graph LR
    HTML[index.html] --> Main[main.tsx]
    Main --> AuthProvider
    AuthProvider --> RouterProvider
    RouterProvider --> Layout
    Layout --> Pages
```

Entry point: `index.html` → `main.tsx`

```typescript
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>
)
```

## Directory Structure

```
src/
├── main.tsx                 # Entry point
├── router.tsx               # Route configuration
├── index.css                # Global styles
├── pages/                   # Page components (15 pages)
│   ├── homepage/
│   ├── login/
│   ├── register/
│   ├── services/
│   ├── areas/
│   ├── my_applet/
│   ├── profile/
│   └── authCallback/
├── components/              # Reusable components
│   ├── Navbar/
│   ├── Footer/
│   ├── Service/
│   ├── Applet/
│   ├── InputBar/
│   └── Buttons/
└── utils/                   # Utilities
    ├── APIs/
    │   └── api.tsx          # Axios instance
    ├── contexts/
    │   ├── AuthContext.tsx
    │   └── Authentification.tsx
    └── services.tsx         # Service definitions
```

## Authentication Flow

```mermaid
sequenceDiagram
    participant App
    participant AuthContext
    participant API
    participant Backend

    Note over App: Initialization
    App->>AuthContext: Mount AuthProvider
    AuthContext->>API: GET /auth/me
    alt Authenticated
        API-->>AuthContext: User data
        AuthContext->>AuthContext: isLoggedIn = true
    else Not authenticated
        API-->>AuthContext: 401
        AuthContext->>AuthContext: isLoggedIn = false
    end

    Note over App: Email/Password Login
    App->>API: POST /auth/login
    API-->>App: Session token (cookie)
    App->>AuthContext: logIn()

    Note over App: OAuth Login
    App->>API: POST /auth/oauth/login
    API-->>App: authUrl
    App->>OAuthProvider: Redirect
    OAuthProvider-->>App: /auth/callback?token=xxx
    App->>API: POST /auth/set-token
    API-->>App: Set cookie
    App->>AuthContext: logIn()
```

## Routing

```mermaid
graph TD
    Root[Layout]
    Root --> Home["Home /"]
    Root --> Services["Services /Services"]
    Root --> Areas["Areas /Areas"]
    Root --> MyApplet["My Applet /my_applet"]
    Root --> Profile["Profile /Profile"]
    Root --> Login["Login /login"]
    Root --> Register["Register /register"]
    Root --> Callback["Callback /auth/callback"]

    Services --> ServiceDetail["Service Detail /Services/:name"]
    Areas --> AreaDetail["Area Detail /Areas/:name"]
    MyApplet --> CreateApplet["Create Applet /my_applet/applet_create"]
```

Routes defined in `src/router.tsx` using `createBrowserRouter`.

## State Management

### Global State (Context API)

**AuthContext**:
- `isLoggedIn: boolean`
- `isLoading: boolean`
- `logIn(): void`
- `logOut(): void`

Initialized on app mount via `GET /auth/me`.

### Local State

Component-level state using `useState` and `useEffect` for:
- Form inputs
- UI state (loading, errors)
- Fetched data

## API Integration

Centralized Axios instance (`src/utils/APIs/api.tsx`):

```typescript
const API = axios.create({
  baseURL: 'https://tristen-unfalsified-aliyah.ngrok-free.dev',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true'
  }
});
```

### Endpoints

- `POST /auth/login` - Email/password login
- `POST /auth/register` - User registration
- `POST /auth/oauth/login` - OAuth initialization
- `GET /auth/me` - Current user
- `GET /service/all` - All services
- `GET /applet/all` - Public applets
- `GET /applet/user` - User applets
- `POST /applet/create` - Create applet
- `GET /event/service/:id` - Service triggers/actions

## Service Integration

29 pre-configured services defined in `src/utils/services.tsx`:

Each service includes:
- `name`: Internal identifier
- `displayName`: User-facing name
- `color`: Brand color
- `logo`: Path to white-themed icon

**Service Matching Algorithm**: Fuzzy matching with normalization, direct match, contains match, and Levenshtein distance scoring.

## Security

- **CORS**: `withCredentials: true` for session cookies
- **Authentication**: Session-based with HttpOnly cookies
- **Protected Routes**: AuthContext guards
- **HTTPS**: All API communication encrypted

## Build Configuration

### Development
```bash
npm run dev               # Vite dev server on port 8081
```

### Production
```bash
npm run build            # TypeScript compilation + Vite build
npm run preview          # Preview build on port 8081
```

### Docker
```dockerfile
FROM node:24-alpine
RUN npm install && npm run build
EXPOSE 8080
CMD ["npm", "run", "preview"]
```

## Configuration Files

- `vite.config.ts`: Port 8081, host configuration, React plugin
- `tsconfig.json`: Root config (references)
- `tsconfig.app.json`: App code (strict: false, ES2022, react-jsx)
- `tsconfig.node.json`: Node/Vite code (strict: true, ES2023)
- `eslint.config.js`: TypeScript ESLint + React Hooks + Fast Refresh

## Accessibility

- Dark mode: `body.dark` class
- Dyslexic font: `body.dyslexique` class with OpenDyslexicMono
- Semantic HTML
- Keyboard navigation

## Performance

- Hot Module Replacement (HMR)
- Tree-shaking
- Co-located CSS
- SVG icons
- Framer Motion for smooth animations
