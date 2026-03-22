export class CreateBranchAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["projectId", "branch", "ref"]);

        const { projectId, branch, ref } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitLab OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://gitlab.com/api/v4/projects/${projectId}/repository/branches?branch=${encodeURIComponent(branch)}&ref=${encodeURIComponent(ref)}`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to create branch: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                branchName: data.name
            };
        } catch (error) {
            console.error("GitLab create branch error:", error);
            throw error;
        }
    }
}

export default new CreateBranchAction();
