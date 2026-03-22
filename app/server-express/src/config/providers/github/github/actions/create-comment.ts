export class CreateCommentAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["owner", "repo", "issueNumber", "body"]);

        const { owner, repo, issueNumber, body } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitHub OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Accept": "application/vnd.github+json",
                        "X-GitHub-Api-Version": "2022-11-28",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ body })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create comment: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                commentId: data.id,
                commentUrl: data.html_url
            };
        } catch (error) {
            console.error("GitHub create comment error:", error);
            throw error;
        }
    }
}

export default new CreateCommentAction();
