export class CreateTaskAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["content"]);

        const { content, description = "", projectId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Todoist OAuth connection required");
        }

        try {
            const taskData: any = {
                content
            };

            if (description) {
                taskData.description = description;
            }

            if (projectId) {
                taskData.project_id = projectId;
            }

            const response = await fetch(
                `https://api.todoist.com/api/v1/tasks`,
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
                throw new Error(`Failed to create task: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                taskId: data.id,
                url: data.url
            };
        } catch (error) {
            console.error("Todoist create task error:", error);
            throw error;
        }
    }
}

export default new CreateTaskAction();
