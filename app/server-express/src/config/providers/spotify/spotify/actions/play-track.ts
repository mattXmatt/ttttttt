export class PlayTrackAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["trackUri"]);

        let { trackUri } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Spotify OAuth connection required");
        }

        // Convert track ID to URI if needed
        if (!trackUri.startsWith("spotify:")) {
            trackUri = `spotify:track:${trackUri}`;
        }

        try {
            const response = await fetch(
                `https://api.spotify.com/v1/me/player/play`,
                {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        uris: [trackUri]
                    })
                }
            );

            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to play track: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Spotify play track error:", error);
            throw error;
        }
    }
}

export default new PlayTrackAction();
