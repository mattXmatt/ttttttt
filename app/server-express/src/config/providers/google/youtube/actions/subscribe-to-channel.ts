export class SubscribeToChannelAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["channelId"]);

        const { channelId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("YouTube OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        snippet: {
                            resourceId: {
                                kind: "youtube#channel",
                                channelId
                            }
                        }
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to subscribe to channel: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                subscriptionId: data.id
            };
        } catch (error) {
            console.error("YouTube subscribe to channel error:", error);
            throw error;
        }
    }
}

export default new SubscribeToChannelAction();
