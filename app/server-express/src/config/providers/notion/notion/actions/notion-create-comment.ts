export class CreateCommentAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["pageId", "comment"]);

        const { pageId, comment } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Notion OAuth connection required");
        }

        try {
            const commentData = {
                parent: { page_id: pageId },
                rich_text: [
                    {
                        type: "text",
                        text: { content: comment }
                    }
                ]
            };

            const response = await fetch(`https://api.notion.com/v1/comments`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Notion-Version": "2022-06-28",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(commentData)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create comment: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                commentId: data.id
            };
        } catch (error) {
            console.error("Notion create comment error:", error);
            throw error;
        }
    }
}

export default new CreateCommentAction();
