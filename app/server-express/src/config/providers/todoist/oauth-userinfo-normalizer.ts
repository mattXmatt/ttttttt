export class TodoistUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const user = this.getValue(userData, "user", {});
        const fullName = this.getValue(user, "full_name");

        return {
            id: this.getValue(user, "id", "").toString(),
            email: this.getValue(user, "email"),
            name: fullName,
            firstName: fullName ? fullName.split(" ")[0] : "",
            lastName: fullName ? fullName.split(" ").slice(1).join(" ") : "",
            avatar: this.getValue(user, "avatar_big") || this.getValue(user, "avatar_medium"),
            provider: "todoist",
        };
    }
}

export default new TodoistUserInfoNormalizer();
