

export class CreateMarkerAction {
    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        const { description = "" } = configuration;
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
            const userId = userData.data[0]?.id;

            const response = await fetch(
                `https://api.twitch.tv/helix/streams/markers`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        user_id: userId,
                        description
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create marker: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                markerId: data.data[0]?.id || ""
            };
        } catch (error) {
            console.error("Twitch create marker error:", error);
            throw error;
        }
    }
}

export default new CreateMarkerAction();
