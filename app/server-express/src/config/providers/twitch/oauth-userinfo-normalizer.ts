export class TwitchUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const data = this.getValue(userData, "data.0", userData);
        const displayName = this.getValue(data, "display_name");
        const login = this.getValue(data, "login");

        return {
            id: this.getValue(data, "id", "").toString(),
            email: this.getValue(data, "email"),
            name: displayName || login,
            firstName: displayName ? displayName.split(" ")[0] : login,
            lastName: displayName ? displayName.split(" ").slice(1).join(" ") : "",
            avatar: this.getValue(data, "profile_image_url"),
            provider: "twitch",
        };
    }
}

export default new TwitchUserInfoNormalizer();
