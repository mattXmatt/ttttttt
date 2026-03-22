export class RedditUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const name = this.getValue(userData, "name");

        return {
            id: this.getValue(userData, "id", "").toString(),
            email: this.getValue(userData, "email"),
            name: name,
            firstName: name || "",
            lastName: "",
            avatar: this.getValue(userData, "icon_img") || this.getValue(userData, "snoovatar_img"),
            provider: "reddit",
        };
    }
}

export default new RedditUserInfoNormalizer();
