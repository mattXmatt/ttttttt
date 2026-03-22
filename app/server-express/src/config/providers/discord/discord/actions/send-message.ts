export class SendMessageAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["botToken", "channelId", "content"]);

        const { botToken, channelId, content } = configuration;

        try {
            const response = await fetch(
                `https://discord.com/api/v10/channels/${channelId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bot ${botToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ content })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to send message: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                messageId: data.id
            };
        } catch (error) {
            console.error("Discord send message error:", error);
            throw error;
        }
    }
}

export default new SendMessageAction();
