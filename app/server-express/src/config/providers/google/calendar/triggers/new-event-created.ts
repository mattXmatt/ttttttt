import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewEventCreatedTrigger {
    private lastCheckedTime: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { calendarId = "primary" } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Calendar OAuth connection required");
        }

        try {
            const now = new Date().toISOString();
            const cacheKey = `${calendarId}`;
            const lastChecked = this.lastCheckedTime.get(cacheKey) || new Date(Date.now() - 600000).toISOString();

            const response = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${lastChecked}&orderBy=updated&maxResults=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch events: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            this.lastCheckedTime.set(cacheKey, now);

            if (!data.items || data.items.length === 0) {
                return { triggered: false };
            }

            const event = data.items[0];

            return {
                triggered: true,
                data: {
                    eventId: event.id,
                    summary: event.summary || "",
                    description: event.description || "",
                    startTime: event.start?.dateTime || event.start?.date || "",
                    endTime: event.end?.dateTime || event.end?.date || "",
                    location: event.location || ""
                }
            };
        } catch (error) {
            console.error("Calendar new event trigger error:", error);
            throw error;
        }
    }
}

export default new NewEventCreatedTrigger();
