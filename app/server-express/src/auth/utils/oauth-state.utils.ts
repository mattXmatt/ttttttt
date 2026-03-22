// https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF

import crypto from "crypto";
import { OAuthState, OAuthType } from "../interfaces/auth.interfaces"

const STATE_MAX_AGE_MS = 10 * 60 * 1000;    // 10min

export const OAuthStateUtils =
{
    // generate a csrf-protected state paramter
    generate: (provider: string, redirectUrl?: string, type: OAuthType = "AUTH", serviceId?: string, userId?: string): string =>
    {
        const state: OAuthState = {
            provider,
            redirectUrl: redirectUrl || "/dashboard",
            csrfToken: crypto.randomBytes(32).toString("hex"),
            timestamp: Date.now(),
            type,
            serviceId,
            userId
        };
        return Buffer.from(JSON.stringify(state)).toString("base64url");
    },

    // validate (and decode) state paramaeter
    validate: (state: string, expectedProvider: string): OAuthState =>
    {
        let stateData: OAuthState;
        try {
            stateData = JSON.parse(
                Buffer.from(state, "base64url").toString()
            ) as OAuthState;
        } catch {
            throw new Error("Invalid state parameter format");
        }
        if (stateData.provider !== expectedProvider) {
            throw new Error("Provider mismatch in state parameter");
        }
        const stateAge = Date.now() - stateData.timestamp;
        if (stateAge > STATE_MAX_AGE_MS) {
            throw new Error("State parameter has expired");
        }
        if (!stateData.csrfToken || !stateData.provider) {
            throw new Error("Invalid state parameter structure");
        }
        return stateData;
    },
};
