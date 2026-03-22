export class DiscordUserInfoNormalizer {
    protected getValue(obj: any, key: string): any {
        return obj && obj[key] !== undefined ? obj[key] : null;
    }

    normalize(userData: any) {
        const username = this.getValue(userData, "username");
        const discriminator = this.getValue(userData, "discriminator");
        const globalName = this.getValue(userData, "global_name");

        // Discord user identifier
        const fullUsername =
            discriminator && discriminator !== "0"
                ? `${username}#${discriminator}`
                : username;

        return {
            id: this.getValue(userData, "id"),
            email: this.getValue(userData, "email"),
            name: globalName || fullUsername,
            firstName: globalName ? globalName.split(" ")[0] : username,
            lastName: globalName ? globalName.split(" ").slice(1).join(" ") : "",
            avatar: this.buildAvatarUrl(
                this.getValue(userData, "id"),
                this.getValue(userData, "avatar")
            ),
            provider: "discord",
        };
    }

    private buildAvatarUrl(userId: string, avatarHash: string | null): string | undefined {
        if (!avatarHash) return undefined;
        return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.png`;
    }
}

export default new DiscordUserInfoNormalizer();
