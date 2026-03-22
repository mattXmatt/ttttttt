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
            throw new Error("Gmail OAuth connection required");
        }

        try {
            const email = [
                `To: ${to}`,
                `Subject: ${subject}`,
                "",
                body
            ].join("\n");

            const encodedEmail = Buffer.from(email).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

            const response = await fetch(
                `https://gmail.googleapis.com/gmail/v1/users/me/messages/send`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ raw: encodedEmail })
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to send email: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                messageId: data.id
            };
        } catch (error) {
            console.error("Gmail send email error:", error);
            throw error;
        }
    }
}

export default new SendEmailAction();
