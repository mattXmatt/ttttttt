// Dans votre fichier pour la route /auth/callback (ex: AuthCallback.jsx)
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Api from "../../utils/APIs/api.tsx";
import { useAuth } from '../../utils/contexts/AuthContext'; // 1. Importer useAuth

function AuthCallback() {
    const location = useLocation();
    const navigate = useNavigate();
    const { logIn } = useAuth(); // 2. Récupérer la fonction logIn du contexte
    const [error, setError] = useState("");
    const [message, setMessage] = useState("Connexion en cours...");

    useEffect(() => {
        const finalizeAuth = async () => {
            const params = new URLSearchParams(location.search);
            const token = params.get('token');
            const oauthError = params.get('error');

            if (oauthError) {
                setError(`An error occurred during the OAuth process : ${oauthError}`);
                return;
            }

            if (token) {
                try {
                    const response = await Api.post('/auth/set-token', { token: token });

                    if (response.data.success) {
                        setMessage("Checking for the session...");
                        await logIn();

                        setMessage("Redirecting...");
                        navigate('/');
                    } else {
                        throw new Error(response.data.message || 'The session could not be set.');
                    }
                } catch (err: any) {
                    const errorMessage = err.response?.data?.message || err.message || 'Unknown error';
                    setError(`Failed to set session: ${errorMessage}`);
                }
            } else {
                setError('No token found in the URL.');
            }
        };
        finalizeAuth();
    }, [location, navigate, logIn]);

    if (error) {
        return <div>Erreur: {error}</div>;
    }

    return <div>{message}</div>;
}

export default AuthCallback;
