import { VariableReplacer } from '../../src/execution/variable-replacer';

describe('VariableReplacer - Advanced Scenarios', () => {
    describe('Complex Nested Replacements', () => {
        test('should replace variables in deeply nested objects', () => {
            const input = {
                level1: {
                    level2: {
                        level3: {
                            message: '{{trigger.user}} posted in {{trigger.channel}}'
                        }
                    }
                }
            };

            const context = {
                trigger: {
                    user: 'Alice',
                    channel: '#general'
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.level1.level2.level3.message).toBe('Alice posted in #general');
        });

        test('should handle arrays of objects with variables', () => {
            const input = {
                messages: [
                    { text: 'Hello {{config.name}}' },
                    { text: 'Your score is {{trigger.score}}' }
                ]
            };

            const context = {
                config: { name: 'World' },
                trigger: { score: 100 }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.messages[0].text).toBe('Hello World');
            expect(result.messages[1].text).toBe('Your score is 100');
        });

        test('should handle multiple variables in same string', () => {
            const input = {
                summary: '{{trigger.author}} created PR #{{trigger.number}} for {{trigger.repository}}'
            };

            const context = {
                trigger: {
                    author: 'john-doe',
                    number: 42,
                    repository: 'my-repo'
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.summary).toBe('john-doe created PR #42 for my-repo');
        });
    });

    describe('Action Result Chaining', () => {
        test('should replace references to previous action results', () => {
            const input = {
                issueId: '{{action.0.issueId}}',
                message: 'Created issue {{action.0.issueId}} with URL {{action.0.url}}'
            };

            const context = {
                action: {
                    0: {
                        issueId: 'PROJ-123',
                        url: 'https://linear.app/issue/PROJ-123'
                    }
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.issueId).toBe('PROJ-123');
            expect(result.message).toBe('Created issue PROJ-123 with URL https://linear.app/issue/PROJ-123');
        });

        test('should handle multiple action results', () => {
            const input = {
                summary: 'Step 1: {{action.0.result}}, Step 2: {{action.1.result}}, Step 3: {{action.2.result}}'
            };

            const context = {
                action: {
                    0: { result: 'Created' },
                    1: { result: 'Updated' },
                    2: { result: 'Completed' }
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.summary).toBe('Step 1: Created, Step 2: Updated, Step 3: Completed');
        });
    });

    describe('Edge Cases and Error Handling', () => {
        test('should leave unresolved variables as-is', () => {
            const input = {
                message: 'Hello {{trigger.nonexistent}}'
            };

            const context = {
                trigger: {
                    name: 'World'
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.message).toBe('Hello {{trigger.nonexistent}}');
        });

        test('should handle empty strings in variables', () => {
            const input = {
                message: 'Name: {{config.name}}'
            };

            const context = {
                config: {
                    name: ''
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.message).toBe('Name: ');
        });

        test('should handle null values', () => {
            const input = {
                value: '{{trigger.nullValue}}'
            };

            const context = {
                trigger: {
                    nullValue: null
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.value).toBe('null');
        });

        test('should handle undefined values', () => {
            const input = {
                value: '{{trigger.undefinedValue}}'
            };

            const context = {
                trigger: {}
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.value).toBe('{{trigger.undefinedValue}}');
        });

        test('should handle boolean values', () => {
            const input = {
                enabled: '{{config.enabled}}',
                disabled: '{{config.disabled}}'
            };

            const context = {
                config: {
                    enabled: true,
                    disabled: false
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.enabled).toBe('true');
            expect(result.disabled).toBe('false');
        });

        test('should handle numeric values', () => {
            const input = {
                count: '{{trigger.count}}',
                price: '{{trigger.price}}'
            };

            const context = {
                trigger: {
                    count: 42,
                    price: 19.99
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.count).toBe('42');
            expect(result.price).toBe('19.99');
        });

        test('should handle special characters in replaced values', () => {
            const input = {
                message: 'Message: {{trigger.text}}'
            };

            const context = {
                trigger: {
                    text: 'Hello! @user #hashtag $special & <brackets>'
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.message).toBe('Message: Hello! @user #hashtag $special & <brackets>');
        });

        test('should handle emojis and unicode characters', () => {
            const input = {
                message: '{{trigger.emoji}} {{trigger.unicode}}'
            };

            const context = {
                trigger: {
                    emoji: '  💻',
                    unicode: 'Hello 世界 мир'
                }
            };

            const result = VariableReplacer.replace(input, context);

            expect(result.message).toBe('  💻 Hello 世界 мир');
        });
    });

    describe('Performance and Large Data', () => {
        test('should handle large objects efficiently', () => {
            const largeObject: any = {
                items: []
            };

            for (let i = 0; i < 100; i++) {
                largeObject.items.push({
                    id: i,
                    name: `Item {{config.prefix}}-${i}`,
                    description: `Description for {{config.prefix}}-${i}`
                });
            }

            const context = {
                config: {
                    prefix: 'TEST'
                }
            };

            const startTime = Date.now();
            const result = VariableReplacer.replace(largeObject, context);
            const endTime = Date.now();

            expect(result.items).toHaveLength(100);
            expect(result.items[0].name).toBe('Item TEST-0');
            expect(result.items[99].name).toBe('Item TEST-99');
            expect(endTime - startTime).toBeLessThan(1000); // Should complete in < 1 second
        });
    });
});
