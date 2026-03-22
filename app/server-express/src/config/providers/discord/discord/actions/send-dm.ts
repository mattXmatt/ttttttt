
export class SendDmAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["botToken", "userId", "message"]);

        const { botToken, userId, message } = configuration;

        try {
            const channelResponse = await fetch("https://discord.com/api/v10/users/@me/channels", {
                method: "POST",
                headers: {
                    "Authorization": `Bot ${botToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ recipient_id: userId }),
            });

            if (!channelResponse.ok) {
                const error = await channelResponse.text();
                throw new Error(`Failed to create DM channel: ${channelResponse.status} - ${error}`);
            }

            const channel: any = await channelResponse.json();

            const messageResponse = await fetch(
                `https://discord.com/api/v10/channels/${channel.id}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bot ${botToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ content: message }),
                }
            );

            if (!messageResponse.ok) {
                const error = await messageResponse.text();
                throw new Error(`Failed to send DM: ${messageResponse.status} - ${error}`);
            }

            const sentMessage: any = await messageResponse.json();

            return {
                success: true,
                messageId: sentMessage.id,
                channelId: channel.id,
            };
        } catch (error) {
            console.error("Discord DM error:", error);
            throw error;
        }
    }
}

export default new SendDmAction();
