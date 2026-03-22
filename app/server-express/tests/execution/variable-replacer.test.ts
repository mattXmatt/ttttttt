import { VariableReplacer } from '../../src/execution/variable-replacer';

describe('VariableReplacer', () => {
    describe('Basic String Replacement', () => {
        test('should replace trigger variables', () => {
            const context = {
                trigger: { trackName: 'The Summoning', artistName: 'Sleep Token' }
            };
            const result = VariableReplacer.replace('{{trigger.trackName}}', context);
            expect(result).toBe('The Summoning');
        });

        test('should replace config variables', () => {
            const context = {
                config: { channelId: '12345', message: 'Hello' }
            };
            const result = VariableReplacer.replace('{{config.channelId}}', context);
            expect(result).toBe('12345');
        });

        test('should replace multiple variables in one string', () => {
            const context = {
                trigger: { trackName: 'The Summoning', artistName: 'Sleep Token' },
                config: { prefix: 'Now playing' }
            };
            const result = VariableReplacer.replace(
                '{{config.prefix}}: {{trigger.trackName}} by {{trigger.artistName}}',
                context
            );
            expect(result).toBe('Now playing: The Summoning by Sleep Token');
        });

        test('should not replace undefined variables', () => {
            const context = { trigger: { name: 'test' } };
            const result = VariableReplacer.replace('{{trigger.missing}}', context);
            expect(result).toBe('{{trigger.missing}}');
        });

        test('should handle empty string replacement', () => {
            const context = { trigger: { empty: '' } };
            const result = VariableReplacer.replace('{{trigger.empty}}', context);
            expect(result).toBe('');
        });
    });

    describe('Previous Action Data Replacement', () => {
        test('should replace action.0 variables (first action)', () => {
            const context = {
                action: {
                    0: { issueId: '42', issueUrl: 'https://github.com/owner/repo/issues/42' }
                }
            };
            const result = VariableReplacer.replace('Issue created: {{action.0.issueUrl}}', context);
            expect(result).toBe('Issue created: https://github.com/owner/repo/issues/42');
        });

        test('should replace action.1 variables (second action)', () => {
            const context = {
                action: {
                    0: { issueId: '42' },
                    1: { commentId: '100', commentUrl: 'https://github.com/owner/repo/issues/42#comment-100' }
                }
            };
            const result = VariableReplacer.replace('{{action.1.commentUrl}}', context);
            expect(result).toBe('https://github.com/owner/repo/issues/42#comment-100');
        });

        test('should combine trigger and previous action data', () => {
            const context = {
                trigger: { repoName: 'my-repo' },
                action: {
                    0: { issueId: '42' }
                }
            };
            const result = VariableReplacer.replace(
                'Issue #{{action.0.issueId}} in {{trigger.repoName}}',
                context
            );
            expect(result).toBe('Issue #42 in my-repo');
        });

        test('should handle multiple previous actions in one string', () => {
            const context = {
                action: {
                    0: { title: 'Bug Report' },
                    1: { commentText: 'Investigating' },
                    2: { labelName: 'bug' }
                }
            };
            const result = VariableReplacer.replace(
                '{{action.0.title}} - {{action.1.commentText}} [{{action.2.labelName}}]',
                context
            );
            expect(result).toBe('Bug Report - Investigating [bug]');
        });
    });

    describe('Nested Path Resolution', () => {
        test('should resolve deeply nested paths', () => {
            const context = {
                trigger: {
                    user: {
                        profile: {
                            name: 'John Doe',
                            settings: {
                                theme: 'dark'
                            }
                        }
                    }
                }
            };
            const result = VariableReplacer.replace('{{trigger.user.profile.name}}', context);
            expect(result).toBe('John Doe');
        });

        test('should resolve nested config paths', () => {
            const context = {
                config: {
                    notification: {
                        email: {
                            recipient: 'test@example.com'
                        }
                    }
                }
            };
            const result = VariableReplacer.replace('{{config.notification.email.recipient}}', context);
            expect(result).toBe('test@example.com');
        });

        test('should return original string for missing nested path', () => {
            const context = {
                trigger: { user: { name: 'John' } }
            };
            const result = VariableReplacer.replace('{{trigger.user.email.address}}', context);
            expect(result).toBe('{{trigger.user.email.address}}');
        });
    });

    describe('Object and Array Replacement', () => {
        test('should replace variables in object values', () => {
            const context = {
                trigger: { title: 'Bug Fix', body: 'Fixed critical bug' }
            };
            const input = {
                issueTitle: '{{trigger.title}}',
                issueBody: '{{trigger.body}}'
            };
            const result = VariableReplacer.replace(input, context);
            expect(result).toEqual({
                issueTitle: 'Bug Fix',
                issueBody: 'Fixed critical bug'
            });
        });

        test('should replace variables in nested objects', () => {
            const context = {
                config: { channelId: '12345', username: 'bot' },
                trigger: { message: 'Hello World' }
            };
            const input = {
                discord: {
                    channel: '{{config.channelId}}',
                    author: '{{config.username}}',
                    content: '{{trigger.message}}'
                }
            };
            const result = VariableReplacer.replace(input, context);
            expect(result).toEqual({
                discord: {
                    channel: '12345',
                    author: 'bot',
                    content: 'Hello World'
                }
            });
        });

        test('should replace variables in arrays', () => {
            const context = {
                trigger: { tag1: 'bug', tag2: 'critical' }
            };
            const input = ['{{trigger.tag1}}', '{{trigger.tag2}}', 'urgent'];
            const result = VariableReplacer.replace(input, context);
            expect(result).toEqual(['bug', 'critical', 'urgent']);
        });

        test('should replace variables in array of objects', () => {
            const context = {
                action: {
                    0: { userId: '123' },
                    1: { userId: '456' }
                }
            };
            const input = [
                { id: '{{action.0.userId}}', role: 'admin' },
                { id: '{{action.1.userId}}', role: 'user' }
            ];
            const result = VariableReplacer.replace(input, context);
            expect(result).toEqual([
                { id: '123', role: 'admin' },
                { id: '456', role: 'user' }
            ]);
        });

        test('should preserve non-string types in objects', () => {
            const context = {
                config: { count: '5' }
            };
            const input = {
                value: '{{config.count}}',
                enabled: true,
                timeout: 3000,
                items: null
            };
            const result = VariableReplacer.replace(input, context);
            expect(result).toEqual({
                value: '5',
                enabled: true,
                timeout: 3000,
                items: null
            });
        });
    });

    describe('Type Coercion', () => {
        test('should convert numbers to strings', () => {
            const context = {
                trigger: { count: 42, price: 99.99 }
            };
            const result = VariableReplacer.replace('Count: {{trigger.count}}, Price: {{trigger.price}}', context);
            expect(result).toBe('Count: 42, Price: 99.99');
        });

        test('should convert booleans to strings', () => {
            const context = {
                config: { enabled: true, verified: false }
            };
            const result = VariableReplacer.replace('Enabled: {{config.enabled}}, Verified: {{config.verified}}', context);
            expect(result).toBe('Enabled: true, Verified: false');
        });

        test('should handle null values', () => {
            const context = {
                trigger: { value: null }
            };
            const result = VariableReplacer.replace('{{trigger.value}}', context);
            expect(result).toBe('null');
        });
    });

    describe('Edge Cases', () => {
        test('should handle malformed variable syntax', () => {
            const context = { trigger: { name: 'test' } };
            expect(VariableReplacer.replace('{{trigger.name', context)).toBe('{{trigger.name');
            expect(VariableReplacer.replace('trigger.name}}', context)).toBe('trigger.name}}');
            expect(VariableReplacer.replace('{trigger.name}', context)).toBe('{trigger.name}');
        });

        test('should handle empty context', () => {
            const result = VariableReplacer.replace('{{trigger.name}}', {});
            expect(result).toBe('{{trigger.name}}');
        });

        test('should handle empty variable path', () => {
            const context = { trigger: { name: 'test' } };
            const result = VariableReplacer.replace('{{}}', context);
            expect(result).toBe('{{}}');
        });

        test('should handle whitespace in variable names', () => {
            const context = {
                trigger: { name: 'test' }
            };
            const result = VariableReplacer.replace('{{ trigger.name }}', context);
            expect(result).toBe('test');
        });

        test('should handle non-object context', () => {
            expect(VariableReplacer.replace('{{trigger.name}}', null)).toBe('{{trigger.name}}');
            expect(VariableReplacer.replace('{{trigger.name}}', undefined)).toBe('{{trigger.name}}');
            expect(VariableReplacer.replace('{{trigger.name}}', 'string')).toBe('{{trigger.name}}');
        });

        test('should handle undefined input', () => {
            const context = { trigger: { name: 'test' } };
            expect(VariableReplacer.replace(undefined, context)).toBeUndefined();
            expect(VariableReplacer.replace(null, context)).toBeNull();
        });

        test('should handle numeric input', () => {
            const context = { trigger: { name: 'test' } };
            expect(VariableReplacer.replace(42, context)).toBe(42);
            expect(VariableReplacer.replace(0, context)).toBe(0);
        });

        test('should handle boolean input', () => {
            const context = { trigger: { name: 'test' } };
            expect(VariableReplacer.replace(true, context)).toBe(true);
            expect(VariableReplacer.replace(false, context)).toBe(false);
        });
    });

    describe('Real-world Scenarios', () => {
        test('Spotify track saved -> Discord message', () => {
            const context = {
                trigger: {
                    trackName: 'The Summoning',
                    artistName: 'Sleep Token',
                    albumName: 'Take Me Back to Eden',
                    savedAt: '2024-10-31T15:30:00Z'
                },
                config: {
                    channelId: '123456789',
                    messageTemplate: 'New track saved'
                }
            };
            const actionConfig = {
                channelId: '{{config.channelId}}',
                message: 'New track saved: {{trigger.trackName}} by {{trigger.artistName}} from {{trigger.albumName}}'
            };
            const result = VariableReplacer.replace(actionConfig, context);
            expect(result).toEqual({
                channelId: '123456789',
                message: 'New track saved: The Summoning by Sleep Token from Take Me Back to Eden'
            });
        });

        test('GitHub push -> Create Linear issue -> Comment on issue', () => {
            const context = {
                trigger: {
                    repoName: 'area-project',
                    pusherName: 'john-doe',
                    commitMessage: 'Fix critical bug in auth',
                    commitSha: 'abc123'
                },
                action: {
                    0: {
                        issueId: 'PROJ-42',
                        issueUrl: 'https://linear.app/team/issue/PROJ-42'
                    }
                },
                config: {
                    teamId: 'team-123',
                    projectId: 'proj-456'
                }
            };

            // Second action: Add comment to Linear issue
            const commentConfig = {
                issueId: '{{action.0.issueId}}',
                comment: 'Created from GitHub push by {{trigger.pusherName}}: {{trigger.commitMessage}} ({{trigger.commitSha}})'
            };

            const result = VariableReplacer.replace(commentConfig, context);
            expect(result).toEqual({
                issueId: 'PROJ-42',
                comment: 'Created from GitHub push by john-doe: Fix critical bug in auth (abc123)'
            });
        });

        test('Twitch stream live -> Create Discord message -> Pin message', () => {
            const context = {
                trigger: {
                    streamerName: 'awesome_streamer',
                    streamTitle: 'Speedrunning Dark Souls',
                    gameTitle: 'Dark Souls',
                    viewerCount: 1234
                },
                action: {
                    0: {
                        messageId: '987654321',
                        channelId: '123456789'
                    }
                },
                config: {
                    discordChannelId: '123456789',
                    notifyRole: '@everyone'
                }
            };

            // Second action: Pin the message
            const pinConfig = {
                channelId: '{{action.0.channelId}}',
                messageId: '{{action.0.messageId}}',
                reason: '{{trigger.streamerName}} is live: {{trigger.streamTitle}}'
            };

            const result = VariableReplacer.replace(pinConfig, context);
            expect(result).toEqual({
                channelId: '123456789',
                messageId: '987654321',
                reason: 'awesome_streamer is live: Speedrunning Dark Souls'
            });
        });

        test('Calendar event created -> Send email -> Log to Notion', () => {
            const context = {
                trigger: {
                    eventTitle: 'Team Meeting',
                    eventStart: '2024-11-01T10:00:00Z',
                    eventLocation: 'Conference Room A',
                    attendees: 'john@example.com, jane@example.com'
                },
                action: {
                    0: {
                        emailId: 'email-123',
                        sentAt: '2024-10-31T15:00:00Z'
                    },
                    1: {
                        notionPageId: 'page-456',
                        notionPageUrl: 'https://notion.so/page-456'
                    }
                },
                config: {
                    notionDatabaseId: 'db-789'
                }
            };

            // Third action: Add another note referencing both previous actions
            const logConfig = {
                databaseId: '{{config.notionDatabaseId}}',
                title: 'Event notification sent',
                properties: {
                    event: '{{trigger.eventTitle}}',
                    emailSent: '{{action.0.emailId}}',
                    loggedAt: '{{action.1.notionPageUrl}}'
                }
            };

            const result = VariableReplacer.replace(logConfig, context);
            expect(result).toEqual({
                databaseId: 'db-789',
                title: 'Event notification sent',
                properties: {
                    event: 'Team Meeting',
                    emailSent: 'email-123',
                    loggedAt: 'https://notion.so/page-456'
                }
            });
        });

        test('Complex nested configuration with all variable types', () => {
            const context = {
                trigger: {
                    user: {
                        id: '123',
                        name: 'John Doe',
                        email: 'john@example.com'
                    },
                    event: {
                        type: 'purchase',
                        amount: 99.99,
                        items: 3
                    }
                },
                action: {
                    0: {
                        orderId: 'ORD-001',
                        status: 'confirmed'
                    },
                    1: {
                        invoiceId: 'INV-001',
                        invoiceUrl: 'https://example.com/invoice/INV-001'
                    }
                },
                config: {
                    notifications: {
                        email: {
                            enabled: true,
                            template: 'purchase-confirmation'
                        },
                        discord: {
                            webhookUrl: 'https://discord.com/webhook/123'
                        }
                    }
                }
            };

            const complexConfig = {
                user: {
                    id: '{{trigger.user.id}}',
                    name: '{{trigger.user.name}}'
                },
                order: {
                    id: '{{action.0.orderId}}',
                    amount: '{{trigger.event.amount}}',
                    invoice: '{{action.1.invoiceUrl}}'
                },
                notification: {
                    message: 'Order {{action.0.orderId}} for {{trigger.user.name}} - Total: ${{trigger.event.amount}} ({{trigger.event.items}} items)',
                    webhookUrl: '{{config.notifications.discord.webhookUrl}}'
                }
            };

            const result = VariableReplacer.replace(complexConfig, context);
            expect(result).toEqual({
                user: {
                    id: '123',
                    name: 'John Doe'
                },
                order: {
                    id: 'ORD-001',
                    amount: '99.99',
                    invoice: 'https://example.com/invoice/INV-001'
                },
                notification: {
                    message: 'Order ORD-001 for John Doe - Total: $99.99 (3 items)',
                    webhookUrl: 'https://discord.com/webhook/123'
                }
            });
        });
    });
});
