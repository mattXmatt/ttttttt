import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewEmailReceivedTrigger {
    private lastCheckedId: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { query = "is:unread" } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Gmail OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}&maxResults=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch emails: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.messages || data.messages.length === 0) {
                return { triggered: false };
            }

            const latestMessageId = data.messages[0].id;
            const cacheKey = `gmail_${query}`;
            const lastId = this.lastCheckedId.get(cacheKey);

            if (lastId === latestMessageId) {
                return { triggered: false };
            }

            this.lastCheckedId.set(cacheKey, latestMessageId);

            if (!lastId) {
                return { triggered: false };
            }

            // Get full message details
            const msgResponse = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages/${latestMessageId}`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!msgResponse.ok) {
                return { triggered: false };
            }

            const message: any = await msgResponse.json();
            const headers = message.payload?.headers || [];
            const from = headers.find((h: any) => h.name === "From")?.value || "";
            const subject = headers.find((h: any) => h.name === "Subject")?.value || "";
            const date = headers.find((h: any) => h.name === "Date")?.value || "";

            return {
                triggered: true,
                data: {
                    messageId: message.id,
                    threadId: message.threadId,
                    from,
                    subject,
                    snippet: message.snippet || "",
                    date
                }
            };
        } catch (error) {
            console.error("Gmail new email trigger error:", error);
            throw error;
        }
    }
}

export default new NewEmailReceivedTrigger();
