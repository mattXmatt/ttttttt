export class CreateChannelAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["botToken", "guildId", "name"]);

        const { botToken, guildId, name, type = 0 } = configuration;

        try {
            const response = await fetch(
                `https://discord.com/api/v10/guilds/${guildId}/channels`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bot ${botToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ name, type })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create channel: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                channelId: data.id,
                channelName: data.name
            };
        } catch (error) {
            console.error("Discord create channel error:", error);
            throw error;
        }
    }
}

export default new CreateChannelAction();
