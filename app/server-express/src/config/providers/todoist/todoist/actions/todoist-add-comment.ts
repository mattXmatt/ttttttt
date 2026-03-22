export class AddCommentAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any, context?: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["content"]);

        const { content } = configuration;
        const taskId = configuration.taskId || context?.trigger?.taskId;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Todoist OAuth connection required");
        }

        if (!taskId) {
            throw new Error("taskId is required to add a comment");
        }

        try {
            const response = await fetch(
                `https://api.todoist.com/api/v1/comments`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        task_id: taskId,
                        content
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
                commentId: data.id
            };
        } catch (error) {
            console.error("Todoist add comment error:", error);
            throw error;
        }
    }
}

export default new AddCommentAction();
