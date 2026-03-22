export class NewCommitPushedTrigger {
  async execute(): Promise<{ triggered: boolean }> {
    throw new Error("GitLab commit trigger is webhook-based. Use GitLab webhooks instead of polling.");
  }
}
export default new NewCommitPushedTrigger();