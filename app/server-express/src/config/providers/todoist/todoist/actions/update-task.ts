export class UpdateTaskAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any, context?: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["content"]);
        const taskId = configuration.taskId || context?.trigger?.taskId;

        const { content, description } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Todoist OAuth connection required");
        }

        if (!taskId) {
            throw new Error("taskId is required to update a task");
        }

        try {
            const taskData: any = {
                content
            };

            if (description) {
                taskData.description = description;
            }

            const response = await fetch(
                `https://api.todoist.com/api/v1/tasks/${taskId}`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(taskData)
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to update task: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                taskId: data.id
            };
        } catch (error) {
            console.error("Todoist update task error:", error);
            throw error;
        }
    }
}

export default new UpdateTaskAction();
