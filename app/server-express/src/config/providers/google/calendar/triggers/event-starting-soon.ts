import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class EventStartingSoonTrigger {
    private notifiedEvents: Set<string> = new Set();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { calendarId = "primary", minutesBefore = 15 } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Calendar OAuth connection required");
        }

        try {
            const now = new Date();
            const futureTime = new Date(now.getTime() + minutesBefore * 60000);

            const response = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${now.toISOString()}&timeMax=${futureTime.toISOString()}&singleEvents=true&orderBy=startTime`,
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

            if (!data.items || data.items.length === 0) {
                return { triggered: false };
            }

            for (const event of data.items) {
                if (!this.notifiedEvents.has(event.id)) {
                    this.notifiedEvents.add(event.id);

                    setTimeout(() => this.notifiedEvents.delete(event.id), minutesBefore * 60000 + 3600000);

                    return {
                        triggered: true,
                        data: {
                            eventId: event.id,
                            summary: event.summary || "",
                            description: event.description || "",
                            startTime: event.start?.dateTime || event.start?.date || "",
                            location: event.location || ""
                        }
                    };
                }
            }

            return { triggered: false };
        } catch (error) {
            console.error("Calendar event starting soon trigger error:", error);
            throw error;
        }
    }
}

export default new EventStartingSoonTrigger();
