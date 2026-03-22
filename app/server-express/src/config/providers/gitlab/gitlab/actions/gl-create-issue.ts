export class CreateIssueAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["projectId", "title"]);

        const { projectId, title, description = "" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitLab OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://gitlab.com/api/v4/projects/${projectId}/issues`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ title, description })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to create issue: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                issueId: data.iid,
                url: data.web_url
            };
        } catch (error) {
            console.error("GitLab create issue error:", error);
            throw error;
        }
    }
}

export default new CreateIssueAction();
