export class GoogleUserInfoNormalizer {
    // Helper to access nested properties
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        return {
            id: this.getValue(userData, "id"),
            email: this.getValue(userData, "email"),
            name: this.getValue(userData, "name"),
            firstName: this.getValue(userData, "given_name"),
            lastName: this.getValue(userData, "family_name"),
            avatar: this.getValue(userData, "picture"),
            provider: "google",
        };
    }
}

export default new GoogleUserInfoNormalizer();
