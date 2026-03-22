export class MergeRequestOpenedTrigger {
    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        throw new Error("GitLab merge request trigger is webhook-based. Use GitLab webhooks instead of polling.");
    }
}

export default new MergeRequestOpenedTrigger();
