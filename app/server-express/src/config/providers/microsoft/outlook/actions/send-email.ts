export class SendEmailAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["to", "subject", "body"]);

        const { to, subject, body } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Microsoft OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://graph.microsoft.com/v1.0/me/sendMail`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        message: {
                            subject,
                            body: { contentType: "Text", content: body },
                            toRecipients: [{ emailAddress: { address: to } }]
                        }
                    })
                }
            );

            if (!response.ok && response.status !== 202) {
                throw new Error(`Failed to send email: ${response.status}`);
            }

            return { success: true };
        } catch (error) {
            console.error("Outlook send email error:", error);
            throw error;
        }
    }
}

export default new SendEmailAction();
