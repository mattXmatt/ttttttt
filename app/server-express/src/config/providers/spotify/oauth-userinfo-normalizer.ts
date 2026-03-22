export class SpotifyUserInfoNormalizer {
    protected getValue(obj: any, path: string, defaultValue: any = null): any {
        return path
            .split(".")
            .reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? defaultValue;
    }

    normalize(userData: any) {
        const displayName = this.getValue(userData, "display_name");
        const userId = this.getValue(userData, "id");
        const name = displayName || userId;
        const nameParts = displayName ? displayName.split(" ") : [userId];
        const firstName = nameParts[0] || userId;
        const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";
        const images = this.getValue(userData, "images", []);
        const avatar = images.length > 0 ? images[0]?.url : undefined;

        return {
            id: userId,
            email: this.getValue(userData, "email"),
            name: name,
            firstName: firstName,
            lastName: lastName,
            avatar: avatar,
            provider: "spotify",
        };
    }
}

export default new SpotifyUserInfoNormalizer();
