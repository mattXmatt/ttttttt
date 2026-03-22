export class SendWebhookAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["webhookUrl", "message"]);

        const { webhookUrl, message, username, avatarUrl } = configuration;

        const payload: any = {
            content: message,
        };

        if (username) payload.username = username;
        if (avatarUrl) payload.avatar_url = avatarUrl;

        const response = await fetch(webhookUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Discord webhook failed: ${response.status} - ${errorText}`);
        }

        return {
            success: true,
            messageId: response.headers.get("x-discord-message-id") || null,
        };
    }
}

export default new SendWebhookAction();
