import { createContext, useContext } from 'react';

export interface AuthContextProps {
    isLoggedIn: boolean;
    isLoading: boolean;
    logIn: () => Promise<void>;
    logOut: () => void;
}

export const AuthContext = createContext<AuthContextProps>({
    isLoggedIn: false,
    isLoading: true,
    logIn: async () => {},
    logOut: () => {}
});

export const useAuth = () => useContext(AuthContext);