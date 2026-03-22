export class CommentOnVideoAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["videoId", "text"]);

        const { videoId, text } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("YouTube OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        snippet: {
                            videoId,
                            topLevelComment: {
                                snippet: {
                                    textOriginal: text
                                }
                            }
                        }
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to comment on video: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                commentId: data.id
            };
        } catch (error) {
            console.error("YouTube comment on video error:", error);
            throw error;
        }
    }
}

export default new CommentOnVideoAction();
