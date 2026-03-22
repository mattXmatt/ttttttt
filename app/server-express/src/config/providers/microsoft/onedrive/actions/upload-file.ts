export class UploadFileAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["fileName", "content"]);

        const { fileName, content } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/drive/root:/${fileName}:/content`,
                {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/octet-stream"
                    },
                    body: content
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to upload file: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                fileId: data.id,
                webUrl: data.webUrl
            };
        } catch (error) {
            console.error("OneDrive upload file error:", error);
            throw error;
        }
    }
}

export default new UploadFileAction();
