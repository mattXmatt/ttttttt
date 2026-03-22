export class CreateFolderAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["folderName"]);

        const { folderName, parentFolderId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Drive OAuth connection required");
        }

        try {
            const metadata: any = {
                name: folderName,
                mimeType: "application/vnd.google-apps.folder"
            };

            if (parentFolderId) {
                metadata.parents = [parentFolderId];
            }

            const response = await fetch(
                `https://www.googleapis.com/drive/v3/files?fields=id,webViewLink`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(metadata)
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create folder: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                folderId: data.id,
                webViewLink: data.webViewLink
            };
        } catch (error) {
            console.error("Drive create folder error:", error);
            throw error;
        }
    }
}

export default new CreateFolderAction();
