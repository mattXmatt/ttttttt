

export class SendChatMessageAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["broadcasterId", "message"]);

        const { broadcasterId, message } = configuration;
        const accessToken = connection?.accessToken;
        const clientId = process.env.TWITCH_CLIENT_ID;

        if (!accessToken) {
            throw new Error("Twitch OAuth connection required");
        }

        if (!clientId) {
            throw new Error("Twitch client ID not configured");
        }

        try {
            // Get sender (bot) user ID
            const userResponse = await fetch(
                `https://api.twitch.tv/helix/users`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId
                    }
                }
            );

            if (!userResponse.ok) {
                throw new Error("Failed to get user info");
            }

            const userData: any = await userResponse.json();
            const senderId = userData.data[0]?.id;

            const response = await fetch(
                `https://api.twitch.tv/helix/chat/messages`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        broadcaster_id: broadcasterId,
                        sender_id: senderId,
                        message
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to send chat message: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                messageId: data.data?.[0]?.message_id || ""
            };
        } catch (error) {
            console.error("Twitch send chat message error:", error);
            throw error;
        }
    }
}

export default new SendChatMessageAction();
