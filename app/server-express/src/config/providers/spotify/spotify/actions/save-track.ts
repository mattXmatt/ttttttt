export class SaveTrackAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    normalizeTrackId(input: string): string {
        if (input.startsWith("spotify:track:")) {
            return input.replace("spotify:track:", "");
        }
        return input.trim();
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["trackId"]);

        const { trackId } = configuration;
        const accessToken = connection?.accessToken;
        const normaliseId = this.normalizeTrackId(trackId);

        if (!accessToken) {
            throw new Error("Spotify OAuth connection required");
        }
        try {
            const response = await fetch(
                `https://api.spotify.com/v1/me/tracks?ids=${normaliseId}`,
                {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                    }
                }
            );

            if (!response.ok && response.status !== 200) {
                const error = await response.text();
                throw new Error(`Failed to save track: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Spotify save track error:", error);
            throw error;
        }
    }
}

export default new SaveTrackAction();
