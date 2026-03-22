export class ShareFileAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["fileId"]);

        const { fileId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/drive/items/${fileId}/createLink`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        type: "view",
                        scope: "anonymous"
                    })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to share file: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                shareUrl: data.link?.webUrl || ""
            };
        } catch (error) {
            console.error("OneDrive share file error:", error);
            throw error;
        }
    }
}

export default new ShareFileAction();
