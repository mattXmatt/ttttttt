// OAuth UserInfo normalizer interface
// Each provider that supports AUTH OAuth implements this

export interface OAuthUserInfoNormalizerInterface
{
    // Normalize user info from OAuth provider to standard format

    // userData: raw user data from provider's userinfo endpoint
    // returns: normalized user info

    normalize(userData: any): {
        id: string;
        email?: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        avatar?: string;
        provider: string;
    };
}

export abstract class OAuthUserInfoNormalizer implements OAuthUserInfoNormalizerInterface
{
    abstract normalize(userData: any): {
        id: string;
        email?: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        avatar?: string;
        provider: string;
    };

    protected getValue(obj: any, path: string, defaultValue: any = null): any
    {
        const keys = path.split(".");
        let value = obj;

        for (const key of keys) {
            if (value && typeof value === "object" && key in value) {
                value = value[key];
            } else {
                return defaultValue;
            }
        }
        return value ?? defaultValue;
    }
}
