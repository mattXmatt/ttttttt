

export class CreateClipAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["broadcasterId"]);

        const { broadcasterId } = configuration;
        const accessToken = connection?.accessToken;
        const clientId = process.env.TWITCH_CLIENT_ID;

        if (!accessToken) {
            throw new Error("Twitch OAuth connection required");
        }

        if (!clientId) {
            throw new Error("Twitch client ID not configured");
        }

        try {
            const response = await fetch(
                `https://api.twitch.tv/helix/clips?broadcaster_id=${broadcasterId}`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId,
                        "Content-Length": "0"
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create clip: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                clipId: data.data[0]?.id || "",
                editUrl: data.data[0]?.edit_url || ""
            };
        } catch (error) {
            console.error("Twitch create clip error:", error);
            throw error;
        }
    }
}

export default new CreateClipAction();
