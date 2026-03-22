import { OAuthProvider, OAuthTokenResponse } from "../interfaces/auth.interfaces";

const basicAuthProviders = ['reddit', 'spotify', 'notion'];
const pkceProviders = ['dropbox'];

export const OAuthTokenService = {
    exchange: async(provider: OAuthProvider, code: string, codeVerifier?: string): Promise<OAuthTokenResponse> => {

        let headers: HeadersInit = {
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
            "User-Agent": "Area/1.0",
        };

        let tokenRequestBody: URLSearchParams;

        if (basicAuthProviders.includes(provider.name)) {
            const credentials = Buffer.from(
                `${provider.clientId}:${provider.clientSecret}`
            ).toString("base64");

            headers["Authorization"] = `Basic ${credentials}`;

            tokenRequestBody = new URLSearchParams({
                code: code,
                grant_type: "authorization_code",
                redirect_uri: provider.redirectUri,
            });

        } else if (pkceProviders.includes(provider.name)) {

            if (!codeVerifier) {
                throw new Error(`PKCE flow failed: code_verifier is missing for ${provider.name}`);
            }

            tokenRequestBody = new URLSearchParams({
                client_id: provider.clientId,
                code: code,
                grant_type: "authorization_code",
                redirect_uri: provider.redirectUri,
                code_verifier: codeVerifier,
            });

        } else {

            tokenRequestBody = new URLSearchParams({
                client_id: provider.clientId,
                client_secret: provider.clientSecret,
                code: code,
                grant_type: "authorization_code",
                redirect_uri: provider.redirectUri,
            });
        }

        const response = await fetch(provider.tokenUrl, {
            method: "POST",
            headers: headers,
            body: tokenRequestBody,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(
                `Token exchange failed for ${provider.name}: ${response.status} ${response.statusText}. Body: ${errorText}`
            );
        }
        return (await response.json()) as OAuthTokenResponse;
    },
};