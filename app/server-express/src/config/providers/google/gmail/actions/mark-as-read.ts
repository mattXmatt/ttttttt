export class MarkAsReadAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["messageId"]);

        const { messageId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Gmail OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}/modify`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        removeLabelIds: ["UNREAD"]
                    })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to mark as read: ${response.status} - ${error}`);
            }

            return {
                success: true
            };
        } catch (error) {
            console.error("Gmail mark as read error:", error);
            throw error;
        }
    }
}

export default new MarkAsReadAction();
