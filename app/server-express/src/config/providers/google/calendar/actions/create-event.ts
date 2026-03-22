export class CreateEventAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["summary", "startDateTime", "endDateTime"]);

        const { calendarId = "primary", summary, description, startDateTime, endDateTime, location } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Calendar OAuth connection required");
        }

        try {
            const eventData: any = {
                summary,
                start: { dateTime: startDateTime, timeZone: "UTC" },
                end: { dateTime: endDateTime, timeZone: "UTC" }
            };

            if (description) eventData.description = description;
            if (location) eventData.location = location;

            const response = await fetch(
                `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(eventData)
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to create event: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                eventId: data.id,
                htmlLink: data.htmlLink
            };
        } catch (error) {
            console.error("Calendar create event error:", error);
            throw error;
        }
    }
}

export default new CreateEventAction();
