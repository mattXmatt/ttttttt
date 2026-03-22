export class CreateFolderAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["name"]);

        const { name } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/drive/root/children`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        folder: {},
                        "@microsoft.graph.conflictBehavior": "rename"
                    })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to create folder: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                folderId: data.id,
                webUrl: data.webUrl
            };
        } catch (error) {
            console.error("OneDrive create folder error:", error);
            throw error;
        }
    }
}

export default new CreateFolderAction();
