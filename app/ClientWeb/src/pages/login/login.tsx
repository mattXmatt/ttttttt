import "./login.css";
import {useEffect, useState} from 'react';
import { Link, useNavigate } from "react-router-dom"
import API from "../../utils/APIs/api";
import { useAuth } from "../../utils/contexts/AuthContext";
import Oauth_Box from "../../components/LogReg/Oauth_box";
import PasswordToggle from "../../components/PasswordButton/PasswordButton";

const LOGIN_PROVIDERS = ["google", "github", "discord", "spotify", "twitch"];


function getLogoForProvider(providerName: string): string {
    console.log(`current provider: ${providerName}`);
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
    // const LOGIN_PROVIDERS: string[] = import.meta.env.VITE_DEFAULT_OAUTH_PROVIDERS.split(' ');
    const map: Map<string, string> = new Map();
    const REDIRECT_URL = window.location.origin + '/auth/callback';
    const promises = LOGIN_PROVIDERS.map(async (providerName) => {
        try {
            const result = await API.post("/auth/oauth/login", {
                provider: providerName,
                redirectUrl: REDIRECT_URL
            });

            if (result.data.success) {
                console.log(`${providerName} - ${result.data.authUrl}`);
                return [providerName, result.data.authUrl] as [string, string];
            } else {
                console.log(`Error on getting provider's login url: ${providerName}`);
                return null;
            }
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

export default function InputsConnectionBlock() {
    const [password, setPassword] = useState("");
    const [email, setEmail] = useState("");
    const { logIn } = useAuth();
    const navigate = useNavigate();
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [oauthProviders, setOauthProviders] = useState(new Map<string, string>);

    // const OauthProviders = await setOauthProviders()

    useEffect(() => {
        const getOauthProviders = async () => {
            const res = await getDefaultOauthProviders();
             setOauthProviders(res);
        }
        getOauthProviders();
    }, [])

    const LoginUser = async () => {
        try {
            const user = await API.post("/auth/login", {
                email,
                password,
            });
            if (user.status === 200) {
                logIn();
                navigate("/");
            } else {
                setErrorMessage("Your Email or Password is invalid");
            }
        } catch (err: any) {
            if (err.response?.status === 401) {
                setErrorMessage("Incorrect email or password.");
            } else {
                setErrorMessage("You didn't fill an input");
            }
            console.error("Error during user login: ", err);
        }
    };

    return (
        <div className='connectionComponent'>
            <div className='registerBlock'>
                <p className="titleRegister">New User ?</p>
                <nav>
                    <Link to="/register" className="linkRegisterNow" aria-label="Go to registration page">Register Now</Link>
                </nav>
            </div>
            <hr className='horizontalBar'/>
            <div className='mailInput'>
                <div className="InputAndTitle">
                <p className="inputTitle">
                    Mail
                </p>
                <input
                    type="text"
                    className="connection_inputBar"
                    aria-label="Email address"
                    value={email}
                    onChange={(e) => {setEmail(e.target.value)}}
                />
                </div>
            </div>
            <div className='passwordInput'>
                <div className="InputAndTitle">
                <p className="inputTitle">
                    Password
                </p>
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
            <div className='buttonBlock'>
                <button className='buttonSave' onClick={LoginUser} aria-label="Sign in">Save</button>
                {/*<Link to="/" className='buttonSave'>Save</Link>*/}
            </div>
            <div className="oauthBlock">
                <p className="oauthTitle">Or sign in with</p>
                <div className="oauthButtons">
                    {Array.from(oauthProviders.entries()).map(([providerName, authUrl]) => (
                        <Oauth_Box
                            title={providerName}
                            logo={getLogoForProvider(providerName)}
                            LoginUrl={authUrl}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}