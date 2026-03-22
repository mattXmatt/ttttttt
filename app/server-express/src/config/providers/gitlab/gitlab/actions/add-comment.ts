export class AddCommentAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["projectId", "issueIid", "body"]);

        const { projectId, issueIid, body } = configuration;
        const accessToken = connection?.accessToken;
        if (!accessToken) {
            throw new Error("GitLab OAuth connection required");
        }

        const headers = {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "User-Agent": "AREA-App"
        };
        
        try {
            const cleanIid = parseInt(issueIid.toString().replace('#', ''), 10);
            const url = `https://gitlab.com/api/v4/projects/${projectId}/issues/${cleanIid}/notes`;
                        
            const response = await fetch(url, {
                method: "POST",
                headers: headers,
                body: JSON.stringify({ body: body })
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to add comment: ${response.status} - ${errorText}`);
            }

            const data: any = await response.json();
            return {
                success: true,
                noteId: data.id
            };

        } catch (error) {
            console.error("GitLab execution error:", error);
            throw error;
        }
    }
}

export default new AddCommentAction();