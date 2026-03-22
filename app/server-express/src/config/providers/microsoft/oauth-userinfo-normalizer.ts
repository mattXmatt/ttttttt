export class MicrosoftUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const displayName = this.getValue(userData, "displayName");
        const givenName = this.getValue(userData, "givenName");
        const surname = this.getValue(userData, "surname");

        return {
            id: this.getValue(userData, "id", "").toString(),
            email: this.getValue(userData, "mail") || this.getValue(userData, "userPrincipalName"),
            name: displayName || `${givenName} ${surname}`.trim(),
            firstName: givenName || "",
            lastName: surname || "",
            avatar: null,
            provider: "microsoft",
        };
    }
}

export default new MicrosoftUserInfoNormalizer();
