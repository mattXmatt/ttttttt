export class KickMemberAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["botToken", "guildId", "userId"]);

        const { botToken, guildId, userId, reason } = configuration;

        try {
            const url = new URL(`https://discord.com/api/v10/guilds/${guildId}/members/${userId}`);

            const response = await fetch(url.toString(), {
                method: "DELETE",
                headers: {
                    "Authorization": `Bot ${botToken}`,
                    ...(reason && { "X-Audit-Log-Reason": encodeURIComponent(reason) })
                }
            });

            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to kick member: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Discord kick member error:", error);
            throw error;
        }
    }
}

export default new KickMemberAction();
