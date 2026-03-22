import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class FileSharedWithMeTrigger {
    private lastCheckedTime: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Drive OAuth connection required");
        }

        try {
            const lastChecked = this.lastCheckedTime || new Date(Date.now() - 600000).toISOString();
            const now = new Date().toISOString();

            const response = await fetch(
                `https://www.googleapis.com/drive/v3/files?q=sharedWithMe and viewedByMeTime > '${lastChecked}'&orderBy=sharedWithMeTime desc&pageSize=1&fields=files(id,name,mimeType,webViewLink,sharedWithMeTime)`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch shared files: ${response.status} - ${error}`);
            }

            const data: any = await response.json();
            this.lastCheckedTime = now;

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
                    sharedTime: file.sharedWithMeTime
                }
            };
        } catch (error) {
            console.error("Drive file shared trigger error:", error);
            throw error;
        }
    }
}

export default new FileSharedWithMeTrigger();
