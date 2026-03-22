export class UpdateEventAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["eventId"]);

        const { calendarId = "primary", eventId, summary, description, startDateTime, endDateTime } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Calendar OAuth connection required");
        }

        try {
            // First, get the existing event
            const getResponse = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!getResponse.ok) {
                const error = await getResponse.text();
                throw new Error(`Failed to fetch event: ${getResponse.status} - ${error}`);
            }

            const existingEvent: any = await getResponse.json();

            // Update only specified fields
            if (summary) existingEvent.summary = summary;
            if (description) existingEvent.description = description;
            if (startDateTime) existingEvent.start = { dateTime: startDateTime, timeZone: "UTC" };
            if (endDateTime) existingEvent.end = { dateTime: endDateTime, timeZone: "UTC" };

            const updateResponse = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
                {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(existingEvent)
                }
            );

            if (!updateResponse.ok) {
                const error = await updateResponse.text();
                throw new Error(`Failed to update event: ${updateResponse.status} - ${error}`);
            }

            const data: any = await updateResponse.json();

            return {
                success: true,
                eventId: data.id
            };
        } catch (error) {
            console.error("Calendar update event error:", error);
            throw error;
        }
    }
}

export default new UpdateEventAction();
