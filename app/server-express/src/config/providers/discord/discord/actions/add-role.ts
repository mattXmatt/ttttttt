export class AddRoleAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["botToken", "guildId", "userId", "roleId"]);

        const { botToken, guildId, userId, roleId } = configuration;

        try {
            const response = await fetch(
                `https://discord.com/api/v10/guilds/${guildId}/members/${userId}/roles/${roleId}`,
                {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bot ${botToken}`,
                        "Content-Length": "0"
                    }
                }
            );

            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to add role: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Discord add role error:", error);
            throw error;
        }
    }
}

export default new AddRoleAction();
