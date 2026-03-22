import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewFileAddedTrigger {
    private lastCheckedTime: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { folderId } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Drive OAuth connection required");
        }

        try {
            const cacheKey = `drive_${folderId || 'root'}`;
            const lastChecked = this.lastCheckedTime.get(cacheKey) || new Date(Date.now() - 600000).toISOString();
            const now = new Date().toISOString();

            let query = `createdTime > '${lastChecked}'`;
            if (folderId) {
                query += ` and '${folderId}' in parents`;
            }

            const response = await fetch(
                `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&orderBy=createdTime desc&pageSize=1&fields=files(id,name,mimeType,webViewLink,createdTime)`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch files: ${response.status} - ${error}`);
            }

            const data: any = await response.json();
            this.lastCheckedTime.set(cacheKey, now);

            if (!data.files || data.files.length === 0) {
                return { triggered: false };
            }

            const file = data.files[0];

            return {
                triggered: true,
                data: {
                    fileId: file.id,
                    fileName: file.name,
                    mimeType: file.mimeType,
                    webViewLink: file.webViewLink,
                    createdTime: file.createdTime
                }
            };
        } catch (error) {
            console.error("Drive new file trigger error:", error);
            throw error;
        }
    }
}

export default new NewFileAddedTrigger();
