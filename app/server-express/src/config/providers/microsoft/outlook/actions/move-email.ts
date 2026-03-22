export class MoveEmailAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["emailId", "destinationId"]);

        const { emailId, destinationId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/messages/${emailId}/move`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ destinationId })
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to move email: ${response.status}`);
            }

            return { success: true };
        } catch (error) {
            console.error("Outlook move email error:", error);
            throw error;
        }
    }
}

export default new MoveEmailAction();
