import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class PageUpdatedTrigger {
    private lastCheckedTime: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { pageId } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Notion OAuth connection required");
        }

        try {
            if (pageId) {
                const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Notion-Version": "2022-06-28"
                    }
                });

                if (!response.ok) {
                    return { triggered: false };
                }

                const page: any = await response.json();
                const lastEditedTime = page.last_edited_time;
                const lastChecked = this.lastCheckedTime.get(pageId) || "";

                this.lastCheckedTime.set(pageId, lastEditedTime);

                if (lastChecked && lastEditedTime > lastChecked) {
                    const title = page.properties?.title?.title?.[0]?.plain_text ||
                                 page.properties?.Name?.title?.[0]?.plain_text || "Untitled";

                    return {
                        triggered: true,
                        data: {
                            pageId: page.id,
                            title,
                            url: page.url,
                            lastEditedTime
                        }
                    };
                }

                return { triggered: false };
            }

            return { triggered: false };
        } catch (error) {
            console.error("Notion page updated trigger error:", error);
            throw error;
        }
    }
}

export default new PageUpdatedTrigger();
