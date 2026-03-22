export class OnAssignationTrigger {
    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        // This trigger is webhook-based, not polling-based
        // The webhook receiver normalizes the payload and executes applets
        // This method is here for consistency but won't be called
        throw new Error("GitHub issue assignment trigger is webhook-based. Use GitHub webhooks instead of polling.");
    }
}

export default new OnAssignationTrigger();
