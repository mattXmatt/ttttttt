import { ConditionEvaluator } from '../../src/execution/condition-evaluator';

describe('ConditionEvaluator - Advanced Scenarios', () => {
    describe('Complex Condition Chains', () => {
        test('should evaluate multiple AND conditions correctly', () => {
            const conditions = {
                conditions: [
                    { field: 'score', operator: 'greater_than', value: 50 },
                    { field: 'status', operator: 'equals', value: 'active' },
                    { field: 'verified', operator: 'equals', value: true }
                ],
                mode: 'all' // All conditions must be true
            };

            const data = {
                score: 75,
                status: 'active',
                verified: true
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });

        test('should fail if any AND condition is false', () => {
            const conditions = {
                conditions: [
                    { field: 'score', operator: 'greater_than', value: 50 },
                    { field: 'status', operator: 'equals', value: 'active' },
                    { field: 'verified', operator: 'equals', value: true }
                ],
                mode: 'all'
            };

            const data = {
                score: 75,
                status: 'inactive', // This fails
                verified: true
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(false);
        });

        test('should evaluate all conditions in AND mode (default)', () => {
            const conditions = {
                conditions: [
                    { field: 'priority', operator: 'equals', value: 'high' },
                    { field: 'urgent', operator: 'equals', value: true },
                    { field: 'deadline', operator: 'less_than', value: 24 }
                ]
            };

            const data = {
                priority: 'high',
                urgent: true,
                deadline: 12 // All match
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });

        test('should fail if any AND condition is false', () => {
            const conditions = {
                conditions: [
                    { field: 'priority', operator: 'equals', value: 'high' },
                    { field: 'urgent', operator: 'equals', value: true }
                ]
            };

            const data = {
                priority: 'low',
                urgent: false
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(false);
        });
    });

    describe('Nested Object Conditions', () => {
        test('should evaluate conditions on nested properties', () => {
            const conditions = {
                conditions: [
                    { field: 'user.role', operator: 'equals', value: 'admin' },
                    { field: 'user.permissions.canDelete', operator: 'equals', value: true }
                ]
            };

            const data = {
                user: {
                    role: 'admin',
                    permissions: {
                        canDelete: true
                    }
                }
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });

        test('should handle missing nested properties', () => {
            const conditions = {
                conditions: [
                    { field: 'user.permissions.canDelete', operator: 'equals', value: true }
                ]
            };

            const data = {
                user: {
                    role: 'user'
                    // permissions is missing
                }
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(false);
        });
    });

    describe('String Operations', () => {
        test('should evaluate contains operator case-insensitively', () => {
            const conditions = {
                conditions: [
                    { field: 'message', operator: 'contains', value: 'ERROR', caseSensitive: false }
                ]
            };

            const data = {
                message: 'This is an error message'
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });

        test('should evaluate contains operator case-sensitively', () => {
            const conditions = {
                conditions: [
                    { field: 'filename', operator: 'contains', value: 'report' }
                ]
            };

            const data = {
                filename: 'report_2024_Q1.pdf'
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });

        test('should evaluate regex for pattern matching', () => {
            const conditions = {
                conditions: [
                    { field: 'filename', operator: 'matches_regex', value: '.*\\.pdf$' }
                ]
            };

            const data = {
                filename: 'document.pdf'
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });
    });

    describe('Numeric Comparisons', () => {
        test('should handle greater_than operator with equal values', () => {
            const conditions = {
                conditions: [
                    { field: 'score', operator: 'greater_than', value: 100 }
                ]
            };

            expect(ConditionEvaluator.evaluate(conditions, { score: 100 })).toBe(false); // Not greater than
            expect(ConditionEvaluator.evaluate(conditions, { score: 150 })).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, { score: 99 })).toBe(false);
        });

        test('should handle less_than operator with boundary values', () => {
            const conditions = {
                conditions: [
                    { field: 'temperature', operator: 'less_than', value: 30 }
                ]
            };

            expect(ConditionEvaluator.evaluate(conditions, { temperature: 30 })).toBe(false); // Not less than
            expect(ConditionEvaluator.evaluate(conditions, { temperature: 25 })).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, { temperature: 31 })).toBe(false);
        });

        test('should handle numeric strings in comparisons', () => {
            const conditions = {
                conditions: [
                    { field: 'count', operator: 'greater_than', value: '50' }
                ]
            };

            const data = {
                count: '100' // String number
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });
    });

    describe('Boolean Conditions', () => {
        test('should handle boolean true comparison', () => {
            const conditions = {
                conditions: [
                    { field: 'isActive', operator: 'equals', value: true }
                ]
            };

            expect(ConditionEvaluator.evaluate(conditions, { isActive: true })).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, { isActive: false })).toBe(false);
        });

        test('should handle boolean false comparison', () => {
            const conditions = {
                conditions: [
                    { field: 'isDeleted', operator: 'equals', value: false }
                ]
            };

            expect(ConditionEvaluator.evaluate(conditions, { isDeleted: false })).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, { isDeleted: true })).toBe(false);
        });
    });

    describe('Real-World Scenarios', () => {
        test('should filter high-priority GitHub issues', () => {
            const conditions = {
                conditions: [
                    { field: 'labels', operator: 'contains', value: 'bug' },
                    { field: 'priority', operator: 'equals', value: 'high' },
                    { field: 'assignee', operator: 'not_equals', value: null }
                ],
                mode: 'all'
            };

            const validIssue = {
                labels: ['bug', 'backend'],
                priority: 'high',
                assignee: 'john-doe'
            };

            const invalidIssue = {
                labels: ['enhancement'],
                priority: 'low',
                assignee: null
            };

            expect(ConditionEvaluator.evaluate(conditions, validIssue)).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, invalidIssue)).toBe(false);
        });

        test('should filter Spotify tracks by genre and popularity', () => {
            const conditions = {
                conditions: [
                    { field: 'genres', operator: 'contains', value: 'rock' },
                    { field: 'popularity', operator: 'greater_than', value: 70 }
                ]
            };

            const popularRock = {
                genres: ['rock', 'alternative'],
                popularity: 85
            };

            const unpopularRock = {
                genres: ['rock'],
                popularity: 45
            };

            expect(ConditionEvaluator.evaluate(conditions, popularRock)).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, unpopularRock)).toBe(false);
        });

        test('should filter Reddit posts by score and subreddit', () => {
            const conditions = {
                conditions: [
                    { field: 'subreddit', operator: 'equals', value: 'programming' },
                    { field: 'score', operator: 'greater_than', value: 100 },
                    { field: 'is_self', operator: 'equals', value: false }
                ]
            };

            const validPost = {
                subreddit: 'programming',
                score: 500,
                is_self: false
            };

            expect(ConditionEvaluator.evaluate(conditions, validPost)).toBe(true);
        });

        test('should filter calendar events within time range', () => {
            const conditions = {
                conditions: [
                    { field: 'startTime', operator: 'greater_than', value: 1609459200 }, // 2021-01-01
                    { field: 'startTime', operator: 'less_than', value: 1640995200 }, // 2022-01-01
                    { field: 'attendees', operator: 'greater_than', value: 5 }
                ]
            };

            const validEvent = {
                startTime: 1625097600, // 2021-07-01
                attendees: 10
            };

            const invalidEvent = {
                startTime: 1641081600, // 2022-01-02 (out of range)
                attendees: 10
            };

            expect(ConditionEvaluator.evaluate(conditions, validEvent)).toBe(true);
            expect(ConditionEvaluator.evaluate(conditions, invalidEvent)).toBe(false);
        });
    });

    describe('Edge Cases', () => {
        test('should handle empty conditions array', () => {
            const conditions = {
                conditions: []
            };

            const result = ConditionEvaluator.evaluate(conditions, { any: 'data' });
            expect(result).toBe(true); // Empty conditions should pass
        });

        test('should handle missing field in data', () => {
            const conditions = {
                conditions: [
                    { field: 'nonexistent', operator: 'equals', value: 'test' }
                ]
            };

            const result = ConditionEvaluator.evaluate(conditions, {});
            expect(result).toBe(false);
        });

        test('should handle array values in contains operator', () => {
            const conditions = {
                conditions: [
                    { field: 'tags', operator: 'contains', value: 'important' }
                ]
            };

            const data = {
                tags: ['important', 'urgent', 'review']
            };

            const result = ConditionEvaluator.evaluate(conditions, data);
            expect(result).toBe(true);
        });
    });
});
