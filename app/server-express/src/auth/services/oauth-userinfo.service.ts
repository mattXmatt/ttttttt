import { OAuthProvider, OAuthUserInfo } from "../interfaces/auth.interfaces";
import { OAuthUserInfoNormalizerLoader } from "./oauth-userinfo-normalizer-loader";

export const OAuthUserInfoService =
{
    // fetch user info from the oauth provider
    fetch: async(provider: OAuthProvider, accessToken: string): Promise<OAuthUserInfo> =>
    {
        let headers: HeadersInit = {
            "Authorization": `Bearer ${accessToken}`,
            "Accept": "application/json",
            "User-Agent": "Area/1.0",
        };

        if (provider.name === 'twitch') {
            headers['Client-Id'] = provider.clientId;
        }
        else if (provider.name === 'notion') {
            headers['Notion-Version'] = '2022-06-28';
        }

        const response = await fetch(provider.userInfoUrl, {
            headers: headers,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to fetch user info for ${provider.name}: ${response.status} ${response.statusText}. Body: ${errorText}`);
        }

        const userData = await response.json();
        return OAuthUserInfoNormalizerLoader.normalize(provider.name, userData);
    }
};
