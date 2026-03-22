import { NewMessageInChannelTrigger } from '../../../../src/config/providers/discord/discord/triggers/new-message-in-channel';

describe('Discord - New Message In Channel Trigger (Webhook)', () => {
    let trigger: NewMessageInChannelTrigger;

    beforeEach(() => {
        trigger = new NewMessageInChannelTrigger();
    });

    test('should throw error indicating webhook-based trigger', async () => {
        const connection = { accessToken: 'mock_token' };
        const configuration = { channelId: '123456789' };

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'Discord new message trigger is webhook-based. Use Discord webhooks instead of polling.'
        );
    });

    test('should throw error even with empty configuration', async () => {
        const connection = { accessToken: 'mock_token' };
        const configuration = {};

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'Discord new message trigger is webhook-based'
        );
    });

    test('should throw error even with null connection', async () => {
        const connection = null;
        const configuration = { channelId: '123456789' };

        await expect(trigger.execute(connection, configuration)).rejects.toThrow(
            'Discord new message trigger is webhook-based'
        );
    });
});
