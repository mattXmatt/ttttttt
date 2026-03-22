export class CompleteTaskAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any, context?: any): Promise<Record<string, any>> {
        const taskId = configuration.taskId || context?.trigger?.taskId;

        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Todoist OAuth connection required");
        }

        if (!taskId) {
            throw new Error("taskId is required to complete a task");
        }

        try {
            const response = await fetch(
                `https://api.todoist.com/api/v1/tasks/${taskId}/close`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to complete task: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Todoist complete task error:", error);
            throw error;
        }
    }
}

export default new CompleteTaskAction();
