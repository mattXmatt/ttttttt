import { UserJoinsServerTrigger } from '../../../../src/config/providers/discord/discord/triggers/user-joins-server';

describe('Discord - User Joins Server Trigger (Webhook)', () => {
    let trigger: UserJoinsServerTrigger;

    beforeEach(() => {
        trigger = new UserJoinsServerTrigger();
    });

    test('should throw error indicating webhook-based trigger', async () => {
        const connection = { accessToken: 'mock_token' };
        const configuration = { serverId: '987654321' };

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'Discord user joins server trigger is webhook-based. Use Discord webhooks instead of polling.'
        );
    });

    test('should throw error even with empty configuration', async () => {
        const connection = { accessToken: 'mock_token' };
        const configuration = {};

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'Discord user joins server trigger is webhook-based'
        );
    });

    test('should throw error even with null connection', async () => {
        const connection = null;
        const configuration = { serverId: '987654321' };

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'Discord user joins server trigger is webhook-based'
        );
    });
});
