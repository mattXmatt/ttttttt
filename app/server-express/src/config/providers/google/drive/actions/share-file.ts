export class ShareFileAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["fileId", "email"]);

        const { fileId, email, role = "reader" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Drive OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/drive/v3/files/${fileId}/permissions?fields=id`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        type: "user",
                        role,
                        emailAddress: email
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to share file: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                permissionId: data.id
            };
        } catch (error) {
            console.error("Drive share file error:", error);
            throw error;
        }
    }
}

export default new ShareFileAction();
