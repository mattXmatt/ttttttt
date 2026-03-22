import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewEmailReceivedTrigger {
    private lastCheckedId: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/messages?$top=1&$orderby=receivedDateTime desc`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to fetch emails: ${response.status}`);
            }

            const data: any = await response.json();
            const emails = data.value || [];

            if (emails.length === 0) {
                return { triggered: false };
            }

            const latestEmail = emails[0];
            const emailId = latestEmail.id;

            if (this.lastCheckedId === emailId) {
                return { triggered: false };
            }

            const previousId = this.lastCheckedId;
            this.lastCheckedId = emailId;

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    emailId,
                    subject: latestEmail.subject,
                    from: latestEmail.from?.emailAddress?.address || "",
                    receivedDateTime: latestEmail.receivedDateTime
                }
            };
        } catch (error) {
            console.error("Outlook new email trigger error:", error);
            throw error;
        }
    }
}

export default new NewEmailReceivedTrigger();
