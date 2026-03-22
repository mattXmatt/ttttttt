export class CreatePostAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["subreddit", "content"]);

        const { subreddit, content, title = "Post from AREA" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Reddit OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://oauth.reddit.com/api/submit`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "User-Agent": "AREA-PROJECT-TEK3/2.0.1 (by team 15)",
                        "Content-Type": "application/x-www-form-urlencoded"
                    },
                    body: new URLSearchParams({
                        sr: subreddit,
                        kind: "self",
                        title: title,
                        text: content
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create post: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                postId: data.json?.data?.id || "",
                url: data.json?.data?.url || ""
            };
        } catch (error) {
            console.error("Reddit create post error:", error);
            throw error;
        }
    }
}

export default new CreatePostAction();
