import React, { useEffect, useState } from "react";
import API from "../APIs/api";
import { AuthContext } from './AuthContext';

interface Props {
    children: React.ReactNode
}

export const AuthProvider = ({children} : Props) => {
    const [isLoggedIn, setLoggedIn] = useState(false);
    const [isLoading, setLoading] = useState(true);

    const checkAuth = async () => {
        try {
            const response = await API.get('/auth/me');
            console.log("Vérification Auth réussie:", response.data);
            setLoggedIn(response.data.success);
        } catch (err) {
            console.log("Vérification Auth échouée:", err);
            setLoggedIn(false);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkAuth();
    }, []);

    const logOut = async () => {
        // ... (votre code logout) ...
        setLoggedIn(false);
    };

    // Assurez-vous que cette fonction correspond à l'interface
    const logIn = async () => {
        setLoading(true);
        await checkAuth();
    }

    return (
        <AuthContext.Provider value={{ isLoading, isLoggedIn, logIn, logOut }}>
            { !isLoading && children }
        </AuthContext.Provider>
    )
}