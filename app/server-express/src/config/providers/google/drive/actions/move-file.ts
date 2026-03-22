export class MoveFileAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["fileId", "newFolderId"]);

        const { fileId, newFolderId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Drive OAuth connection required");
        }

        try {
            // Get current parents
            const getResponse = await fetch(
                `https://www.googleapis.com/drive/v3/files/${fileId}?fields=parents`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!getResponse.ok) {
                const error = await getResponse.text();
                throw new Error(`Failed to get file: ${getResponse.status} - ${error}`);
            }

            const fileData: any = await getResponse.json();
            const previousParents = fileData.parents?.join(',') || '';

            // Move file
            const response = await fetch(
                `https://www.googleapis.com/drive/v3/files/${fileId}?addParents=${newFolderId}&removeParents=${previousParents}&fields=id`,
                {
                    method: "PATCH",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to move file: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                fileId: data.id
            };
        } catch (error) {
            console.error("Drive move file error:", error);
            throw error;
        }
    }
}

export default new MoveFileAction();
