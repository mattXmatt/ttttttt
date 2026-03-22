import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class CalendarEventCreatedTrigger {
    private lastCheckedId: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/events?$top=1&$orderby=createdDateTime desc`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to fetch events: ${response.status}`);
            }

            const data: any = await response.json();
            const events = data.value || [];

            if (events.length === 0) {
                return { triggered: false };
            }

            const latestEvent = events[0];
            const eventId = latestEvent.id;

            if (this.lastCheckedId === eventId) {
                return { triggered: false };
            }

            const previousId = this.lastCheckedId;
            this.lastCheckedId = eventId;

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    eventId,
                    subject: latestEvent.subject,
                    start: latestEvent.start?.dateTime || "",
                    end: latestEvent.end?.dateTime || ""
                }
            };
        } catch (error) {
            console.error("Outlook calendar event trigger error:", error);
            throw error;
        }
    }
}

export default new CalendarEventCreatedTrigger();
