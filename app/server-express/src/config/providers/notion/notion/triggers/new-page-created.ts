import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewPageCreatedTrigger {
    private lastCheckedTime: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { databaseId } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Notion OAuth connection required");
        }

        try {
            const cacheKey = `notion_${databaseId || 'all'}`;
            const lastChecked = this.lastCheckedTime.get(cacheKey) || new Date(Date.now() - 600000).toISOString();
            const now = new Date().toISOString();

            let url = `https://api.notion.com/v1/search`;
            let body: any = {
                filter: { property: "object", value: "page" },
                sort: { direction: "descending", timestamp: "created_time" },
                page_size: 1
            };

            if (databaseId) {
                url = `https://api.notion.com/v1/databases/${databaseId}/query`;
                body = {
                    sorts: [{ timestamp: "created_time", direction: "descending" }],
                    page_size: 1
                };
            }

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Notion-Version": "2022-06-28",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch pages: ${response.status} - ${error}`);
            }

            const data: any = await response.json();
            this.lastCheckedTime.set(cacheKey, now);

            if (!data.results || data.results.length === 0) {
                return { triggered: false };
            }

            const page = data.results[0];
            const createdTime = page.created_time;

            if (createdTime <= lastChecked) {
                return { triggered: false };
            }

            const title = page.properties?.title?.title?.[0]?.plain_text ||
                         page.properties?.Name?.title?.[0]?.plain_text || "Untitled";

            return {
                triggered: true,
                data: {
                    pageId: page.id,
                    title,
                    url: page.url,
                    createdTime
                }
            };
        } catch (error) {
            console.error("Notion new page trigger error:", error);
            throw error;
        }
    }
}

export default new NewPageCreatedTrigger();
