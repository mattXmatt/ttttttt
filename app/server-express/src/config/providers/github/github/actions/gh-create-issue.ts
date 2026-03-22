export class CreateIssueAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["owner", "repo", "title"]);

        const { owner, repo, title, body, labels } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("GitHub OAuth connection required");
        }

        try {
            const issueData: any = {
                title,
                ...(body && { body }),
                ...(labels && { labels: labels.split(',').map((l: string) => l.trim()) })
            };

            const response = await fetch(
                `https://api.github.com/repos/${owner}/${repo}/issues`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Accept": "application/vnd.github+json",
                        "X-GitHub-Api-Version": "2022-11-28",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(issueData)
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create issue: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                issueNumber: data.number,
                issueUrl: data.html_url
            };
        } catch (error) {
            console.error("GitHub create issue error:", error);
            throw error;
        }
    }
}

export default new CreateIssueAction();
