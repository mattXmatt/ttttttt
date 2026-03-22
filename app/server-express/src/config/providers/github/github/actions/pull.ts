export class PullAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["owner", "repo"]);

        const { owner, repo, branch = "main" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitHub OAuth connection required");
        }

        try {
            // Get the latest commit on the branch
            const response = await fetch(
                `https://api.github.com/repos/${owner}/${repo}/commits/${branch}`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Accept": "application/vnd.github+json",
                        "X-GitHub-Api-Version": "2022-11-28"
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to pull repository: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                latestCommit: data.sha,
                commitMessage: data.commit.message,
                author: data.commit.author.name
            };
        } catch (error) {
            console.error("GitHub pull error:", error);
            throw error;
        }
    }
}

export default new PullAction();
