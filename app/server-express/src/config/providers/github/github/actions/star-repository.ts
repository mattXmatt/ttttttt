export class StarRepositoryAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["owner", "repo"]);

        const { owner, repo } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitHub OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://api.github.com/user/starred/${owner}/${repo}`,
                {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Accept": "application/vnd.github+json",
                        "X-GitHub-Api-Version": "2022-11-28",
                        "Content-Length": "0"
                    }
                }
            );

            if (!response.ok && response.status !== 204) {
                const error = await response.text();
                throw new Error(`Failed to star repository: ${response.status} - ${error}`);
            }

            return {
                success: true,
                repository: `${owner}/${repo}`
            };
        } catch (error) {
            console.error("GitHub star repository error:", error);
            throw error;
        }
    }
}

export default new StarRepositoryAction();
