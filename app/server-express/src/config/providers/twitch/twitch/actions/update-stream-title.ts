

export class UpdateStreamTitleAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["title"]);

        const { title } = configuration;

        const accessToken = connection?.accessToken;
        const clientId = process.env.TWITCH_CLIENT_ID;

        if (!accessToken) {
            throw new Error("Twitch OAuth connection required");
        }

        if (!clientId) {
            throw new Error("Twitch client ID not configured");
        }

        try {
            // Get broadcaster ID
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
            const broadcasterId = userData.data[0]?.id;

            const response = await fetch(
                `https://api.twitch.tv/helix/channels?broadcaster_id=${broadcasterId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ title })
                }
            );
            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to update stream title: ${response.status} - ${error}`);
            }
            return {
                success: true
            };
        } catch (error) {
            console.error("Twitch update stream title error:", error);
            throw error;
        }
    }
}

export default new UpdateStreamTitleAction();
