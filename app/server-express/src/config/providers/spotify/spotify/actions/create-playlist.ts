export class CreatePlaylistAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["name"]);

        const { name, description, public: isPublic = false } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Spotify OAuth connection required");
        }

        try {
            // First, get user ID
            const userResponse = await fetch(
                `https://api.spotify.com/v1/me`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!userResponse.ok) {
                const error = await userResponse.text();
                throw new Error(`Failed to get user: ${userResponse.status} - ${error}`);
            }

            const userData: any = await userResponse.json();

            // Create playlist
            const response = await fetch(
                `https://api.spotify.com/v1/users/${userData.id}/playlists`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        description,
                        public: isPublic
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create playlist: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                playlistId: data.id,
                playlistUrl: data.external_urls.spotify
            };
        } catch (error) {
            console.error("Spotify create playlist error:", error);
            throw error;
        }
    }
}

export default new CreatePlaylistAction();
