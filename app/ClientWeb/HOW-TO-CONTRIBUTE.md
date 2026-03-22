# ClientWeb Contribution Guide

## Prerequisites

- Node.js 20.x+
- npm 10.x+
- Git

## Setup

```bash
git clone <repository-url>
cd Area/app/ClientWeb
npm install
```

### Configure Environment

Create `.env`:
```env
VITE_API_BASE_URL=http://localhost:8080
```

Update `src/utils/APIs/api.tsx` to use environment variable:
```typescript
const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  withCredentials: true
});
```

### Run

```bash
npm run dev    # Development server on port 8081
```

## Development Workflow

```bash
git checkout -b feature/feature-name
# Make changes
npm run lint
npm run build:typecheck
git commit -m "feat: description"
git push origin feature/feature-name
```

Commit prefixes: `feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore`

## Code Standards

Follow [TypeScript](https://www.typescriptlang.org/docs/) and [React](https://react.dev/) best practices.

```bash
npm run lint              # Run ESLint
npx tsc --noEmit          # Type check
```

### Component Patterns

**Functional Component**:
```typescript
interface Props {
  title: string;
  onSubmit: (data: FormData) => void;
}

const MyComponent: React.FC<Props> = ({ title, onSubmit }) => {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    // Side effects
  }, []);

  return <div>{title}</div>;
};

export default MyComponent;
```

**Page Component** (`src/pages/my_page/MyPage.tsx`):
```typescript
const MyPage: React.FC = () => {
  return <div className="my-page">Content</div>;
};
```

Add route in `src/router.tsx`:
```typescript
{ path: "/my-page", element: <MyPage /> }
```

### State Management

**Access AuthContext**:
```typescript
import { useAuth } from '../../utils/contexts/Authentification';

const { isLoggedIn, logIn, logOut } = useAuth();
```

### API Integration

```typescript
import API from '../../utils/APIs/api';

const fetchData = async () => {
  try {
    const response = await API.get('/endpoint');
    return response.data;
  } catch (error) {
    console.error('Error:', error);
  }
};
```

### Styling

Component-specific CSS:
```
MyComponent/
├── MyComponent.tsx
└── MyComponent.css
```

CSS with theme support:
```css
.my-component {
  background: white;
  color: black;
}

body.dark .my-component {
  background: #1a1a1a;
  color: white;
}
```

## Testing

Testing framework not currently implemented. Recommended: Vitest + React Testing Library.

## Building

**Development**:
```bash
npm run dev
```

**Production**:
```bash
npm run build            # Output to dist/
npm run preview          # Preview on port 8081
```

**Docker**:
```bash
docker build -t area-clientweb .
docker run -p 8080:8080 area-clientweb
```

## Common Tasks

### Add Service
1. Add icon to `public/images/white_icon/`
2. Update `src/utils/services.tsx`:
```typescript
{
  name: 'my_service',
  displayName: 'My Service',
  color: '#FF5733',
  logo: '/images/white_icon/my_service.svg'
}
```

### Add Route
Edit `src/router.tsx`:
```typescript
{ path: "/new-route", element: <NewComponent /> }
```

### Add Global State
Create context in `src/utils/contexts/`:
```typescript
const MyContext = createContext<MyContextType | undefined>(undefined);

export const MyProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [value, setValue] = useState('');
  return (
    <MyContext.Provider value={{ value, setValue }}>
      {children}
    </MyContext.Provider>
  );
};

export const useMyContext = () => {
  const context = useContext(MyContext);
  if (!context) throw new Error('Must be used within MyProvider');
  return context;
};
```

## Troubleshooting

**Port in use**:
```bash
lsof -ti:8081 | xargs kill -9
```

**Module errors**:
```bash
rm -rf node_modules package-lock.json
npm install
```

**Type errors**:
```bash
npm run build:typecheck
```

**Vite cache**:
```bash
rm -rf node_modules/.vite
npm run dev
```

## Resources

- [React Documentation](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)
- [React Router](https://reactrouter.com/)
- [Axios Documentation](https://axios-http.com/)
