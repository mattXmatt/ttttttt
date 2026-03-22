export class AddCommentAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["content"]);

        const { content, postId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Reddit OAuth connection required");
        }

        if (!postId) {
            throw new Error("postId is required to add a comment");
        }

        try {
            const response = await fetch(
                `https://oauth.reddit.com/api/comment`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "User-Agent": "AREA-PROJECT-TEK3/2.0.1 (by team 15)",
                        "Content-Type": "application/x-www-form-urlencoded"
                    },
                    body: new URLSearchParams({
                        thing_id: `t3_${postId}`,
                        text: content
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to add comment: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                commentId: data.json?.data?.things?.[0]?.data?.id || ""
            };
        } catch (error) {
            console.error("Reddit add comment error:", error);
            throw error;
        }
    }
}

export default new AddCommentAction();
