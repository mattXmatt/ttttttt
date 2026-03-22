export class CreateCalendarEventAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["subject", "startDateTime", "endDateTime"]);

        const { subject, startDateTime, endDateTime, body = "" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/events`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        subject,
                        body: { contentType: "Text", content: body },
                        start: { dateTime: startDateTime, timeZone: "UTC" },
                        end: { dateTime: endDateTime, timeZone: "UTC" }
                    })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to create event: ${response.status}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                eventId: data.id
            };
        } catch (error) {
            console.error("Outlook create event error:", error);
            throw error;
        }
    }
}

export default new CreateCalendarEventAction();
