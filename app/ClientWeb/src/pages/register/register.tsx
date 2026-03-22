import "./register.css";
import { useAuth } from "../../utils/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import API from "../../utils/APIs/api";
import Oauth_Box from "../../components/LogReg/Oauth_box";
import PasswordToggle from "../../components/PasswordButton/PasswordButton";

const LOGIN_PROVIDERS = ["google", "github", "discord", "spotify", "twitch"];

function getLogoForProvider(providerName: string): string {
    switch (providerName.toLowerCase()) {
        case "google":
            return "images/google.png";
        case "github":
            return "images/github-mark.png";
        case "discord":
            return "images/discord-icon.png";
        case "spotify":
            return "images/spotify-icon.png";
        case "twitch":
            return "images/twitch-icon.png";
        default:
            return "images/google.png";
    }
}

async function getDefaultOauthProviders() {
    const map: Map<string, string> = new Map();
    const REDIRECT_URL = window.location.origin + "/auth/callback";

    const promises = LOGIN_PROVIDERS.map(async (providerName) => {
        try {
            const result = await API.post("/auth/oauth/login", {
                provider: providerName,
                redirectUrl: REDIRECT_URL,
            });

            if (result.data.success) {
                return [providerName, result.data.authUrl] as [string, string];
            }
            return null;
        } catch (error) {
            console.error(`Failed to fetch auth URL for ${providerName}:`, error);
            return null;
        }
    });

    const results = await Promise.all(promises);

    for (const res of results) {
        if (res) {
            map.set(res[0], res[1]);
        }
    }

    return map;
}

export default function Register() {
    const [username, setName] = useState("");
    const [lastName, setSurname] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [oauthProviders, setOauthProviders] = useState(new Map<string, string>());
    const { logIn } = useAuth();
    const navigate = useNavigate();
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        const fetchOauthProviders = async () => {
            const res = await getDefaultOauthProviders();
            setOauthProviders(res);
        };
        fetchOauthProviders();
    }, []);

    const handleRegister = async () => {
        setErrorMessage("");
        try {
            const response = await API.post("/auth/register", {
                email,
                password,
                firstName: username,
                lastName,
            });

            if (response.status === 201) {
                logIn();
                navigate("/");
            } else {
                setErrorMessage("Registration failed. Please check your information.");
            }
        } catch (err: any) {
            if (err.response?.status === 400) {
                setErrorMessage(
                    "Invalid email or password format. Your password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character."
                );
            } else {
                setErrorMessage("An unexpected error occurred. Please try again later.");
            }
            console.error("Error during user registration: ", err);
        }
    };

    return (
        <div className="connectionComponent">
            <div className="registerBlock">
                <p className="titleRegister">Already on AREA ?</p>
                <nav>
                    <Link to="/login" className="linkRegisterNow">
                        Log in here
                    </Link>
                </nav>
            </div>

            <hr className="horizontalBar" />

            <div className="usernameInput">
                <div className="InputAndTitle">
                    <p className="inputTitle">Name</p>
                    <input
                        type="text"
                        className="connection_inputBar"
                        aria-label="First name"
                        value={username}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>
            </div>

            <div className="surnameInput">
                <div className="InputAndTitle">
                    <p className="inputTitle">Surname</p>
                    <input
                        type="text"
                        className="connection_inputBar"
                        aria-label="Last name"
                        value={lastName}
                        onChange={(e) => setSurname(e.target.value)}
                    />
                </div>
            </div>

            <div className="mailInput">
                <div className="InputAndTitle">
                    <p className="inputTitle">Mail</p>
                    <input
                        type="text"
                        className="connection_inputBar"
                        aria-label="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
            </div>

            <div className="passwordInput">
                <div className="InputAndTitle">
                    <p className="inputTitle">Password</p>
                    <div className="passwordField">
                        <input
                            type={passwordVisible ? "text" : "password"}
                            className="connection_inputBar"
                            aria-label="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <PasswordToggle onToggle={setPasswordVisible} />
                    </div>
                </div>
            </div>

            {errorMessage && <p className="errorMessage">{errorMessage}</p>}

            <div className="buttonBlock">
                <button className="buttonSave" onClick={handleRegister} aria-label="Create account">
                    Save
                </button>
            </div>

            <div className="oauthBlock">
                <p className="oauthTitle">Or sign in with</p>
                <div className="oauthButtons">
                    {Array.from(oauthProviders.entries()).map(
                        ([providerName, authUrl]) => (
                            <Oauth_Box
                                key={providerName}
                                title={providerName}
                                logo={getLogoForProvider(providerName)}
                                LoginUrl={authUrl}
                            />
                        )
                    )}
                </div>
            </div>
        </div>
    );
}