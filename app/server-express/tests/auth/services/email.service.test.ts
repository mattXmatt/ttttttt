// Mock nodemailer before imports
const mockSendMail = jest.fn();
jest.mock('nodemailer', () => ({
    __esModule: true,
    default: {
        createTransport: jest.fn(() => ({
            sendMail: mockSendMail,
        })),
    },
}));

// Mock env
jest.mock('../../../src/env', () => ({
    env: {
        EMAIL_HOST: 'smtp.test.com',
        EMAIL_PORT: 587,
        EMAIL_SECURE: false,
        EMAIL_USER: 'test@example.com',
        EMAIL_PASSWORD: 'testpassword',
        EMAIL_FROM: 'noreply@area.com',
    },
}));

import { EmailService } from '../../../src/auth/services/email.service';

describe('EmailService', () => {
    beforeEach(() => {
        mockSendMail.mockClear();
    });

    describe('sendVerificationCode()', () => {
        it('should send verification code email successfully', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendVerificationCode('user@example.com', '123456');

            expect(mockSendMail).toHaveBeenCalledTimes(1);
            expect(mockSendMail).toHaveBeenCalledWith(
                expect.objectContaining({
                    from: 'noreply@area.com',
                    to: 'user@example.com',
                    subject: 'AREA - Email Verification Code',
                })
            );
        });

        it('should include verification code in email body', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendVerificationCode('user@example.com', '987654');

            const emailOptions = mockSendMail.mock.calls[0][0];
            expect(emailOptions.html).toContain('987654');
            expect(emailOptions.text).toContain('987654');
        });

        it('should include expiry information in email', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendVerificationCode('user@example.com', '123456');

            const emailOptions = mockSendMail.mock.calls[0][0];
            expect(emailOptions.html).toContain('10 minutes');
            expect(emailOptions.text).toContain('10 minutes');
        });

        it('should throw error when email sending fails', async () => {
            mockSendMail.mockRejectedValueOnce(new Error('SMTP error'));

            await expect(
                EmailService.sendVerificationCode('user@example.com', '123456')
            ).rejects.toThrow('Failed to send verification email');
        });

        it('should send both HTML and plain text versions', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendVerificationCode('user@example.com', '123456');

            const emailOptions = mockSendMail.mock.calls[0][0];
            expect(emailOptions.html).toBeDefined();
            expect(emailOptions.text).toBeDefined();
            expect(typeof emailOptions.html).toBe('string');
            expect(typeof emailOptions.text).toBe('string');
        });
    });

    describe('sendAccountLinkingNotification()', () => {
        it('should send account linking notification successfully', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendAccountLinkingNotification('user@example.com', 'Google');

            expect(mockSendMail).toHaveBeenCalledTimes(1);
            expect(mockSendMail).toHaveBeenCalledWith(
                expect.objectContaining({
                    from: 'noreply@area.com',
                    to: 'user@example.com',
                    subject: 'AREA - Account Linked Successfully',
                })
            );
        });

        it('should include provider name in notification', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendAccountLinkingNotification('user@example.com', 'GitHub');

            const emailOptions = mockSendMail.mock.calls[0][0];
            expect(emailOptions.html).toContain('GitHub');
            expect(emailOptions.text).toContain('GitHub');
        });

        it('should not throw error when notification sending fails', async () => {
            mockSendMail.mockRejectedValueOnce(new Error('SMTP error'));

            // Should not throw, just log error
            await expect(
                EmailService.sendAccountLinkingNotification('user@example.com', 'Google')
            ).resolves.not.toThrow();
        });

        it('should send both HTML and plain text versions', async () => {
            mockSendMail.mockResolvedValueOnce({ messageId: 'test-message-id' });

            await EmailService.sendAccountLinkingNotification('user@example.com', 'Discord');

            const emailOptions = mockSendMail.mock.calls[0][0];
            expect(emailOptions.html).toBeDefined();
            expect(emailOptions.text).toBeDefined();
        });
    });
});
