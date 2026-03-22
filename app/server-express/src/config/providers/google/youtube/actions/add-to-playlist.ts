export class AddToPlaylistAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["playlistId", "videoId"]);

        const { playlistId, videoId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("YouTube OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        snippet: {
                            playlistId,
                            resourceId: {
                                kind: "youtube#video",
                                videoId
                            }
                        }
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to add video to playlist: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                playlistItemId: data.id
            };
        } catch (error) {
            console.error("YouTube add to playlist error:", error);
            throw error;
        }
    }
}

export default new AddToPlaylistAction();
