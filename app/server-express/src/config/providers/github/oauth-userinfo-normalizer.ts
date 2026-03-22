export class GitHubUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const name = this.getValue(userData, "name");
        const login = this.getValue(userData, "login");

        return {
            id: this.getValue(userData, "id", "").toString(),
            email: this.getValue(userData, "email"),
            name: name || login,
            firstName: name ? name.split(" ")[0] : login,
            lastName: name ? name.split(" ").slice(1).join(" ") : "",
            avatar: this.getValue(userData, "avatar_url"),
            provider: "github",
        };
    }
}

export default new GitHubUserInfoNormalizer();
