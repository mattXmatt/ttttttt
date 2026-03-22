export class UpvotePostAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any, context?: any): Promise<Record<string, any>> {
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Reddit OAuth connection required");
        }

        const postId = context?.trigger?.postId || configuration.postId;

        if (!postId) {
            throw new Error("postId is required to upvote a post");
        }

        try {
            const response = await fetch(
                `https://oauth.reddit.com/api/vote`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "User-Agent": "AREA-PROJECT-TEK3/2.0.1 (by team 15)",
                        "Content-Type": "application/x-www-form-urlencoded"
                    },
                    body: new URLSearchParams({
                        id: `t3_${postId}`,
                        dir: "1"
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to upvote post: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Reddit upvote post error:", error);
            throw error;
        }
    }
}

export default new UpvotePostAction();
