export class LikeVideoAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["videoId"]);

        const { videoId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("YouTube OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/videos/rate?id=${videoId}&rating=like`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Length": "0"
                    }
                }
            );

            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to like video: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("YouTube like video error:", error);
            throw error;
        }
    }
}

export default new LikeVideoAction();
