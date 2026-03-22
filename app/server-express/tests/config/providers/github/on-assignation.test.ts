import { OnAssignationTrigger } from '../../../../src/config/providers/github/github/triggers/on-assignation';

describe('GitHub - On Assignation Trigger (Webhook)', () => {
    let trigger: OnAssignationTrigger;

    beforeEach(() => {
        trigger = new OnAssignationTrigger();
    });

    test('should throw error indicating webhook-based trigger', async () => {
        const connection = { accessToken: 'mock_github_token' };
        const configuration = { repository: 'owner/repo' };

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'GitHub issue assignment trigger is webhook-based. Use GitHub webhooks instead of polling.'
        );
    });

    test('should throw error even with empty configuration', async () => {
        const connection = { accessToken: 'mock_github_token' };
        const configuration = {};

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'GitHub issue assignment trigger is webhook-based'
        );
    });

    test('should throw error even with null connection', async () => {
        const connection = null;
        const configuration = { repository: 'owner/repo' };

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'GitHub issue assignment trigger is webhook-based'
        );
    });
});
