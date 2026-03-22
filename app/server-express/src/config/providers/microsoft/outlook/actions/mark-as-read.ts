export class MarkAsReadAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        const { emailId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        if (!emailId) {
            throw new Error("emailId is required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/messages/${emailId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ isRead: true })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to mark as read: ${response.status}`);
            }

            return { success: true };
        } catch (error) {
            console.error("Outlook mark as read error:", error);
            throw error;
        }
    }
}

export default new MarkAsReadAction();
