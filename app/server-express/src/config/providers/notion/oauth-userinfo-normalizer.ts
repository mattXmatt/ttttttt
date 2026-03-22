export class NotionUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const name = this.getValue(userData, "name");
        const person = this.getValue(userData, "person");
        const email = this.getValue(person, "email");

        return {
            id: this.getValue(userData, "id", "").toString(),
            email: email,
            name: name || email,
            firstName: name ? name.split(" ")[0] : email ? email.split("@")[0] : "",
            lastName: name ? name.split(" ").slice(1).join(" ") : "",
            avatar: this.getValue(userData, "avatar_url"),
            provider: "notion",
        };
    }
}

export default new NotionUserInfoNormalizer();
