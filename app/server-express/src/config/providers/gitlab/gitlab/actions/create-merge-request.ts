export class CreateMergeRequestAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["projectId", "title", "sourceBranch", "targetBranch"]);

        const { projectId, title, sourceBranch, targetBranch, description = "" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitLab OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://gitlab.com/api/v4/projects/${projectId}/merge_requests`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title,
                        source_branch: sourceBranch,
                        target_branch: targetBranch,
                        description
                    })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to create merge request: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                mergeRequestId: data.iid,
                url: data.web_url
            };
        } catch (error) {
            console.error("GitLab create merge request error:", error);
            throw error;
        }
    }
}

export default new CreateMergeRequestAction();
