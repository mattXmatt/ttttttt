import { PasswordUtils } from '../../../src/auth/utils/password.utils';

describe('PasswordUtils', () => {
    describe('validate', () => {
        describe('Valid Passwords', () => {
            test('should accept password with all required criteria', () => {
                const result = PasswordUtils.validate('Password123');
                expect(result.valid).toBe(true);
                expect(result.message).toBeUndefined();
            });

            test('should accept password with minimum length', () => {
                const result = PasswordUtils.validate('Pass123X');
                expect(result.valid).toBe(true);
            });

            test('should accept password with special characters', () => {
                const result = PasswordUtils.validate('Pass123!@#');
                expect(result.valid).toBe(true);
            });

            test('should accept long password', () => {
                const result = PasswordUtils.validate('VeryLongPassword123WithManyCharacters');
                expect(result.valid).toBe(true);
            });

            test('should accept password with multiple uppercase letters', () => {
                const result = PasswordUtils.validate('PASSWORDpwd123');
                expect(result.valid).toBe(true);
            });

            test('should accept password with multiple numbers', () => {
                const result = PasswordUtils.validate('Pass12345678');
                expect(result.valid).toBe(true);
            });
        });

        describe('Invalid Passwords - Length', () => {
            test('should reject password with less than 8 characters', () => {
                const result = PasswordUtils.validate('Pass12');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must be at least 8 characters');
            });

            test('should reject empty password', () => {
                const result = PasswordUtils.validate('');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must be at least 8 characters');
            });

            test('should reject 7 character password', () => {
                const result = PasswordUtils.validate('Pass123');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must be at least 8 characters');
            });
        });

        describe('Invalid Passwords - Uppercase', () => {
            test('should reject password without uppercase letter', () => {
                const result = PasswordUtils.validate('password123');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain an uppercase letter');
            });

            test('should reject password with only lowercase and numbers', () => {
                const result = PasswordUtils.validate('abcdef123456');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain an uppercase letter');
            });
        });

        describe('Invalid Passwords - Lowercase', () => {
            test('should reject password without lowercase letter', () => {
                const result = PasswordUtils.validate('PASSWORD123');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain a lowecase letter');
            });

            test('should reject password with only uppercase and numbers', () => {
                const result = PasswordUtils.validate('ABCDEF123456');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain a lowecase letter');
            });
        });

        describe('Invalid Passwords - Numbers', () => {
            test('should reject password without number', () => {
                const result = PasswordUtils.validate('PasswordOnly');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain a number');
            });

            test('should reject password with only letters', () => {
                const result = PasswordUtils.validate('OnlyLetters');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain a number');
            });

            test('should reject password with special characters but no numbers', () => {
                const result = PasswordUtils.validate('Pass!@#$word');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain a number');
            });
        });

        describe('Edge Cases', () => {
            test('should handle password with spaces', () => {
                const result = PasswordUtils.validate('Pass 123 Word');
                expect(result.valid).toBe(true);
            });

            test('should handle password with unicode characters', () => {
                const result = PasswordUtils.validate('Password123é');
                expect(result.valid).toBe(true);
            });

            test('should handle password with emojis', () => {
                const result = PasswordUtils.validate('Password123😀');
                expect(result.valid).toBe(true);
            });

            test('should handle password with only numbers and required length', () => {
                const result = PasswordUtils.validate('12345678');
                expect(result.valid).toBe(false);
                expect(result.message).toBe('Password must contain an uppercase letter');
            });
        });
    });

    describe('hash and verify', () => {
        test('should hash password and verify correctly', async () => {
            const password = 'TestPassword123';
            const hash = await PasswordUtils.hash(password);

            expect(hash).toBeDefined();
            expect(hash).not.toBe(password);
            expect(hash.length).toBeGreaterThan(0);

            const isValid = await PasswordUtils.verify(password, hash);
            expect(isValid).toBe(true);
        });

        test('should reject incorrect password', async () => {
            const password = 'CorrectPassword123';
            const wrongPassword = 'WrongPassword123';
            const hash = await PasswordUtils.hash(password);

            const isValid = await PasswordUtils.verify(wrongPassword, hash);
            expect(isValid).toBe(false);
        });

        test('should generate different hashes for same password', async () => {
            const password = 'SamePassword123';
            const hash1 = await PasswordUtils.hash(password);
            const hash2 = await PasswordUtils.hash(password);

            expect(hash1).not.toBe(hash2);

            const isValid1 = await PasswordUtils.verify(password, hash1);
            const isValid2 = await PasswordUtils.verify(password, hash2);

            expect(isValid1).toBe(true);
            expect(isValid2).toBe(true);
        });

        test('should handle empty password hash', async () => {
            const password = '';
            const hash = await PasswordUtils.hash(password);

            const isValid = await PasswordUtils.verify('', hash);
            expect(isValid).toBe(true);

            const isInvalid = await PasswordUtils.verify('notEmpty', hash);
            expect(isInvalid).toBe(false);
        });

        test('should handle special characters in password', async () => {
            const password = 'P@ssw0rd!#$%^&*()';
            const hash = await PasswordUtils.hash(password);

            const isValid = await PasswordUtils.verify(password, hash);
            expect(isValid).toBe(true);
        });

        test('should be case sensitive', async () => {
            const password = 'TestPassword123';
            const hash = await PasswordUtils.hash(password);

            const isValid1 = await PasswordUtils.verify('TestPassword123', hash);
            const isValid2 = await PasswordUtils.verify('testpassword123', hash);

            expect(isValid1).toBe(true);
            expect(isValid2).toBe(false);
        });

        test('should handle very long passwords', async () => {
            const password = 'A'.repeat(100) + 'b1';
            const hash = await PasswordUtils.hash(password);

            const isValid = await PasswordUtils.verify(password, hash);
            expect(isValid).toBe(true);
        });

        test('should handle unicode characters', async () => {
            const password = 'Pässwörd123';
            const hash = await PasswordUtils.hash(password);

            const isValid = await PasswordUtils.verify(password, hash);
            expect(isValid).toBe(true);
        });
    });
});
