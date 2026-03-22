export class NewMessageInChannelTrigger {
    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        // This trigger is webhook-based, not polling-based
        // The webhook receiver normalizes the payload and executes applets
        // This method is here for consistency but won't be called
        throw new Error("Discord new message trigger is webhook-based. Use Discord webhooks instead of polling.");
    }
}

export default new NewMessageInChannelTrigger();
