import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewFileUploadedTrigger {
    private lastCheckedId: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/drive/root/children?$top=1&$orderby=createdDateTime desc`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to fetch files: ${response.status}`);
            }

            const data: any = await response.json();
            const files = (data.value || []).filter((item: any) => item.file);

            if (files.length === 0) {
                return { triggered: false };
            }

            const latestFile = files[0];
            const fileId = latestFile.id;

            if (this.lastCheckedId === fileId) {
                return { triggered: false };
            }

            const previousId = this.lastCheckedId;
            this.lastCheckedId = fileId;

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    fileId,
                    fileName: latestFile.name,
                    webUrl: latestFile.webUrl
                }
            };
        } catch (error) {
            console.error("OneDrive new file trigger error:", error);
            throw error;
        }
    }
}

export default new NewFileUploadedTrigger();
