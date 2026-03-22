import { ConditionEvaluator } from '../../src/execution/condition-evaluator';

describe('ConditionEvaluator', () => {
    describe('Equals Operator', () => {
        test('should return true when values are equal (case sensitive)', () => {
            const conditions = {
                conditions: [
                    { field: 'artistName', operator: 'equals', value: 'Sleep Token', caseSensitive: true }
                ]
            };
            const data = { artistName: 'Sleep Token' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when values are not equal (case sensitive)', () => {
            const conditions = {
                conditions: [
                    { field: 'artistName', operator: 'equals', value: 'Sleep Token', caseSensitive: true }
                ]
            };
            const data = { artistName: 'sleep token' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should return true when values are equal (case insensitive)', () => {
            const conditions = {
                conditions: [
                    { field: 'artistName', operator: 'equals', value: 'Sleep Token', caseSensitive: false }
                ]
            };
            const data = { artistName: 'sleep token' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should handle numeric equality', () => {
            const conditions = {
                conditions: [
                    { field: 'viewerCount', operator: 'equals', value: 100 }
                ]
            };
            const data = { viewerCount: 100 };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should handle boolean equality', () => {
            const conditions = {
                conditions: [
                    { field: 'isLive', operator: 'equals', value: true }
                ]
            };
            const data = { isLive: true };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });
    });

    describe('Not Equals Operator', () => {
        test('should return true when values are not equal', () => {
            const conditions = {
                conditions: [
                    { field: 'status', operator: 'not_equals', value: 'draft' }
                ]
            };
            const data = { status: 'published' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when values are equal', () => {
            const conditions = {
                conditions: [
                    { field: 'status', operator: 'not_equals', value: 'published' }
                ]
            };
            const data = { status: 'published' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle case insensitive not equals', () => {
            const conditions = {
                conditions: [
                    { field: 'game', operator: 'not_equals', value: 'VALORANT', caseSensitive: false }
                ]
            };
            const data = { game: 'valorant' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });
    });

    describe('Contains Operator', () => {
        test('should return true when string contains substring', () => {
            const conditions = {
                conditions: [
                    { field: 'title', operator: 'contains', value: 'bug' }
                ]
            };
            const data = { title: 'Fix critical bug in auth' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when string does not contain substring', () => {
            const conditions = {
                conditions: [
                    { field: 'title', operator: 'contains', value: 'feature' }
                ]
            };
            const data = { title: 'Fix critical bug in auth' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle case sensitive contains', () => {
            const conditions = {
                conditions: [
                    { field: 'message', operator: 'contains', value: 'ERROR', caseSensitive: true }
                ]
            };
            const data = { message: 'An error occurred' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle case insensitive contains', () => {
            const conditions = {
                conditions: [
                    { field: 'message', operator: 'contains', value: 'ERROR', caseSensitive: false }
                ]
            };
            const data = { message: 'An error occurred' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });
    });

    describe('Not Contains Operator', () => {
        test('should return true when string does not contain substring', () => {
            const conditions = {
                conditions: [
                    { field: 'description', operator: 'not_contains', value: 'WIP' }
                ]
            };
            const data = { description: 'Completed feature' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when string contains substring', () => {
            const conditions = {
                conditions: [
                    { field: 'description', operator: 'not_contains', value: 'WIP' }
                ]
            };
            const data = { description: 'WIP: In progress' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });
    });

    describe('Greater Than Operator', () => {
        test('should return true when value is greater', () => {
            const conditions = {
                conditions: [
                    { field: 'viewerCount', operator: 'greater_than', value: 100 }
                ]
            };
            const data = { viewerCount: 150 };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when value is equal or less', () => {
            const conditions = {
                conditions: [
                    { field: 'viewerCount', operator: 'greater_than', value: 100 }
                ]
            };
            const data = { viewerCount: 100 };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle string numbers', () => {
            const conditions = {
                conditions: [
                    { field: 'score', operator: 'greater_than', value: '50' }
                ]
            };
            const data = { score: '75' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });
    });

    describe('Less Than Operator', () => {
        test('should return true when value is less', () => {
            const conditions = {
                conditions: [
                    { field: 'priority', operator: 'less_than', value: 5 }
                ]
            };
            const data = { priority: 3 };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when value is equal or greater', () => {
            const conditions = {
                conditions: [
                    { field: 'priority', operator: 'less_than', value: 5 }
                ]
            };
            const data = { priority: 5 };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });
    });

    describe('Matches Regex Operator', () => {
        test('should return true when value matches regex', () => {
            const conditions = {
                conditions: [
                    { field: 'email', operator: 'matches_regex', value: '^[a-z]+@example\\.com$' }
                ]
            };
            const data = { email: 'john@example.com' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when value does not match regex', () => {
            const conditions = {
                conditions: [
                    { field: 'email', operator: 'matches_regex', value: '^[a-z]+@example\\.com$' }
                ]
            };
            const data = { email: 'john123@example.com' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle case sensitive regex', () => {
            const conditions = {
                conditions: [
                    { field: 'code', operator: 'matches_regex', value: '^[A-Z]{3}$', caseSensitive: true }
                ]
            };
            const data = { code: 'abc' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle case insensitive regex', () => {
            const conditions = {
                conditions: [
                    { field: 'code', operator: 'matches_regex', value: '^[A-Z]{3}$', caseSensitive: false }
                ]
            };
            const data = { code: 'abc' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });
    });

    describe('Nested Field Access', () => {
        test('should access nested object fields', () => {
            const conditions = {
                conditions: [
                    { field: 'user.name', operator: 'equals', value: 'John Doe' }
                ]
            };
            const data = {
                user: {
                    name: 'John Doe',
                    email: 'john@example.com'
                }
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should access deeply nested fields', () => {
            const conditions = {
                conditions: [
                    { field: 'commit.author.name', operator: 'equals', value: 'Jane Smith' }
                ]
            };
            const data = {
                commit: {
                    author: {
                        name: 'Jane Smith',
                        email: 'jane@example.com'
                    }
                }
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false for missing nested fields', () => {
            const conditions = {
                conditions: [
                    { field: 'user.profile.avatar', operator: 'equals', value: 'default.png' }
                ]
            };
            const data = {
                user: {
                    name: 'John'
                }
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });
    });

    describe('Multiple Conditions (AND logic)', () => {
        test('should return true when all conditions pass', () => {
            const conditions = {
                conditions: [
                    { field: 'artistName', operator: 'equals', value: 'Sleep Token' },
                    { field: 'viewerCount', operator: 'greater_than', value: 100 },
                    { field: 'isLive', operator: 'equals', value: true }
                ]
            };
            const data = {
                artistName: 'Sleep Token',
                viewerCount: 150,
                isLive: true
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false when any condition fails', () => {
            const conditions = {
                conditions: [
                    { field: 'artistName', operator: 'equals', value: 'Sleep Token' },
                    { field: 'viewerCount', operator: 'greater_than', value: 100 },
                    { field: 'isLive', operator: 'equals', value: true }
                ]
            };
            const data = {
                artistName: 'Sleep Token',
                viewerCount: 50,
                isLive: true
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle complex multi-condition scenarios', () => {
            const conditions = {
                conditions: [
                    { field: 'repo.name', operator: 'contains', value: 'area', caseSensitive: false },
                    { field: 'commit.message', operator: 'not_contains', value: 'WIP' },
                    { field: 'branch', operator: 'matches_regex', value: '^(main|master|develop)$' }
                ]
            };
            const data = {
                repo: { name: 'AREA-Project' },
                commit: { message: 'feat: add new feature' },
                branch: 'main'
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });
    });

    describe('Edge Cases', () => {
        test('should return true when conditions object has no conditions array', () => {
            const conditions = {};
            const data = { anything: 'value' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return true when conditions array is empty', () => {
            const conditions = { conditions: [] };
            const data = { anything: 'value' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should return false for unknown operator', () => {
            const conditions = {
                conditions: [
                    { field: 'value', operator: 'unknown_operator', value: 'test' }
                ]
            };
            const data = { value: 'test' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle undefined field values', () => {
            const conditions = {
                conditions: [
                    { field: 'nonexistent', operator: 'equals', value: 'test' }
                ]
            };
            const data = { other: 'value' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });

        test('should handle null values', () => {
            const conditions = {
                conditions: [
                    { field: 'value', operator: 'equals', value: null }
                ]
            };
            const data = { value: null };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('should default to case sensitive when not specified', () => {
            const conditions = {
                conditions: [
                    { field: 'text', operator: 'equals', value: 'Test' }
                ]
            };
            const data = { text: 'test' };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(false);
        });
    });

    describe('Real-world Scenarios', () => {
        test('Spotify: Only trigger for specific artist', () => {
            const conditions = {
                conditions: [
                    { field: 'artistName', operator: 'equals', value: 'Sleep Token', caseSensitive: false }
                ]
            };
            const data = {
                trackName: 'The Summoning',
                artistName: 'Sleep Token',
                albumName: 'Take Me Back to Eden'
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('Twitch: Only trigger if viewer count above threshold', () => {
            const conditions = {
                conditions: [
                    { field: 'viewerCount', operator: 'greater_than', value: 1000 }
                ]
            };
            const data = {
                streamerName: 'awesome_streamer',
                viewerCount: 1500,
                isLive: true
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('GitHub: Only trigger for main branch, excluding WIP commits', () => {
            const conditions = {
                conditions: [
                    { field: 'branch', operator: 'equals', value: 'main' },
                    { field: 'commitMessage', operator: 'not_contains', value: 'WIP' },
                    { field: 'commitMessage', operator: 'not_contains', value: 'draft' }
                ]
            };
            const data = {
                repo: 'area-project',
                branch: 'main',
                commitMessage: 'feat: add new automation',
                pusher: 'john-doe'
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('Gmail: Only trigger for important emails from specific domain', () => {
            const conditions = {
                conditions: [
                    { field: 'from', operator: 'matches_regex', value: '@company\\.com$' },
                    { field: 'subject', operator: 'contains', value: '[URGENT]', caseSensitive: false },
                    { field: 'isRead', operator: 'equals', value: false }
                ]
            };
            const data = {
                from: 'boss@company.com',
                subject: '[Urgent] Project deadline',
                isRead: false
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });

        test('Discord: Only trigger for messages in specific channel mentioning user', () => {
            const conditions = {
                conditions: [
                    { field: 'channelName', operator: 'equals', value: 'announcements' },
                    { field: 'content', operator: 'contains', value: '@john' },
                    { field: 'author.bot', operator: 'equals', value: false }
                ]
            };
            const data = {
                channelName: 'announcements',
                content: 'Hey @john, check this out!',
                author: {
                    name: 'Jane',
                    bot: false
                }
            };
            expect(ConditionEvaluator.evaluate(conditions, data)).toBe(true);
        });
    });
});
