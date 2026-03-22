/**
 * Applet Execution Integration Tests
 *
 * These tests verify the full applet execution flow including:
 * - Variable replacement in trigger->action flows
 * - Multi-step action execution with action.0, action.1, etc.
 * - Prebuilt applet template instantiation
 * - Nested variable replacement
 * - Condition evaluation with variable-replaced data
 */

import { Executor } from '../../../src/execution/executor';
import { VariableReplacer } from '../../../src/execution/variable-replacer';
import { ConditionEvaluator } from '../../../src/execution/condition-evaluator';

describe('Applet Execution Integration Tests', () => {
    describe('Single-Step Applet Execution', () => {
        test('should replace trigger variables in action configuration', () => {
            const triggerData = {
                trackName: 'The Summoning',
                artistName: 'Sleep Token',
                albumName: 'Take Me Back to Eden',
                savedAt: '2024-10-31T15:30:00Z',
                trackUrl: 'https://open.spotify.com/track/abc123'
            };

            const actionConfig = {
                channelId: '{{config.channelId}}',
                message: 'New track saved!\nTrack: {{trigger.trackName}}\nArtist: {{trigger.artistName}}\nAlbum: {{trigger.albumName}}\nListen: {{trigger.trackUrl}}'
            };

            const userConfig = {
                channelId: '123456789'
            };

            const context = {
                trigger: triggerData,
                config: userConfig
            };

            const result = VariableReplacer.replace(actionConfig, context);

            expect(result).toEqual({
                channelId: '123456789',
                message: 'New track saved!\nTrack: The Summoning\nArtist: Sleep Token\nAlbum: Take Me Back to Eden\nListen: https://open.spotify.com/track/abc123'
            });
        });

        test('should handle GitHub push to Discord notification', () => {
            const triggerData = {
                repository: 'octocat/Hello-World',
                branch: 'main',
                commits: 3,
                pusher: 'octocat',
                commitMessage: 'feat: add new feature',
                commitSha: 'abc123def456',
                compareUrl: 'https://github.com/octocat/Hello-World/compare/abc...def'
            };

            const actionConfig = {
                botToken: '{{config.discordBotToken}}',
                userId: '{{config.discordUserId}}',
                message: 'GitHub Push Alert!\nRepository: {{trigger.repository}}\nBranch: {{trigger.branch}}\nCommits: {{trigger.commits}}\nPusher: {{trigger.pusher}}\n{{trigger.compareUrl}}'
            };

            const userConfig = {
                discordBotToken: 'MTk4NjIyNDgzNDcxOTI1MjQ4.ABC',
                discordUserId: '987654321'
            };

            const context = {
                trigger: triggerData,
                config: userConfig
            };

            const result = VariableReplacer.replace(actionConfig, context);

            expect(result.message).toContain('Repository: octocat/Hello-World');
            expect(result.message).toContain('Branch: main');
            expect(result.message).toContain('Commits: 3');
            expect(result.message).toContain('Pusher: octocat');
            expect(result.message).toContain('https://github.com/octocat/Hello-World/compare/abc...def');
            expect(result.botToken).toBe('MTk4NjIyNDgzNDcxOTI1MjQ4.ABC');
            expect(result.userId).toBe('987654321');
        });

        test('should handle Twitch stream live to Twitter notification', () => {
            const triggerData = {
                streamerName: 'awesome_streamer',
                streamTitle: 'Speedrunning Dark Souls',
                gameTitle: 'Dark Souls',
                viewerCount: 1234,
                thumbnailUrl: 'https://static-cdn.jtvnw.net/previews-ttv/live_user_awesome_streamer.jpg',
                streamUrl: 'https://twitch.tv/awesome_streamer'
            };

            const actionConfig = {
                tweetText: '{{trigger.streamerName}} is now live!\n{{trigger.streamTitle}}\nPlaying: {{trigger.gameTitle}}\nWatch: {{trigger.streamUrl}}'
            };

            const context = {
                trigger: triggerData,
                config: {}
            };

            const result = VariableReplacer.replace(actionConfig, context);

            expect(result.tweetText).toBe(
                'awesome_streamer is now live!\n' +
                'Speedrunning Dark Souls\n' +
                'Playing: Dark Souls\n' +
                'Watch: https://twitch.tv/awesome_streamer'
            );
        });
    });

    describe('Multi-Step Applet Execution', () => {
        test('should replace previous action results in subsequent actions', () => {
            const triggerData = {
                title: 'Critical bug in production',
                description: 'Users unable to login',
                priority: 'high'
            };

            const step1Config = {
                teamId: '{{config.linearTeamId}}',
                title: '{{trigger.title}}',
                description: '{{trigger.description}}',
                priority: '{{trigger.priority}}'
            };

            const userConfig = {
                linearTeamId: 'TEAM-123',
                slackChannelId: 'C123456'
            };

            const context1 = {
                trigger: triggerData,
                config: userConfig
            };

            const step1Result = VariableReplacer.replace(step1Config, context1);

            const mockLinearResponse = {
                issueId: 'ISSUE-42',
                issueUrl: 'https://linear.app/team/issue/ISSUE-42',
                title: 'Critical bug in production'
            };

            const step2Config = {
                channelId: '{{config.slackChannelId}}',
                message: 'New Linear issue created!\nTitle: {{trigger.title}}\nIssue: {{action.0.issueUrl}}\nID: {{action.0.issueId}}'
            };

            const context2 = {
                trigger: triggerData,
                config: userConfig,
                action: {
                    0: mockLinearResponse
                }
            };

            const step2Result = VariableReplacer.replace(step2Config, context2);

            expect(step2Result).toEqual({
                channelId: 'C123456',
                message: 'New Linear issue created!\nTitle: Critical bug in production\nIssue: https://linear.app/team/issue/ISSUE-42\nID: ISSUE-42'
            });
        });

        test('should handle three-step workflow with chained action results', () => {
            const triggerData = {
                repository: 'company/api',
                branch: 'main',
                pusher: 'john.doe'
            };

            const userConfig = {
                githubRepo: 'company/api',
                linearTeamId: 'TEAM-DEV',
                slackChannelId: 'C-DEPLOY'
            };

            const action0Result = {
                issueId: 'DEPLOY-123',
                issueNumber: 123,
                issueUrl: 'https://github.com/company/api/issues/123',
                issueTitle: 'Deploy: main branch update'
            };

            const action1Result = {
                taskId: 'LINEAR-456',
                taskUrl: 'https://linear.app/company/issue/LINEAR-456',
                taskTitle: 'Monitor deployment'
            };

            const step2Config = {
                channelId: '{{config.slackChannelId}}',
                message: 'Deployment workflow initiated!\nRepo: {{trigger.repository}}\nBranch: {{trigger.branch}}\nPusher: {{trigger.pusher}}\n\nGitHub Issue: {{action.0.issueUrl}}\nLinear Task: {{action.1.taskUrl}}\n\nTracking IDs:\n- GitHub: #{{action.0.issueNumber}}\n- Linear: {{action.1.taskId}}'
            };

            const context = {
                trigger: triggerData,
                config: userConfig,
                action: {
                    0: action0Result,
                    1: action1Result
                }
            };

            const result = VariableReplacer.replace(step2Config, context);

            expect(result.message).toContain('Repo: company/api');
            expect(result.message).toContain('Branch: main');
            expect(result.message).toContain('Pusher: john.doe');
            expect(result.message).toContain('GitHub Issue: https://github.com/company/api/issues/123');
            expect(result.message).toContain('Linear Task: https://linear.app/company/issue/LINEAR-456');
            expect(result.message).toContain('GitHub: #123');
            expect(result.message).toContain('Linear: LINEAR-456');
        });

        test('should handle deeply nested action result references', () => {
            const triggerData = {
                eventType: 'user_signup',
                userEmail: 'new.user@example.com'
            };

            const action0Result = {
                user: {
                    id: 'user-123',
                    profile: {
                        email: 'new.user@example.com',
                        name: 'New User',
                        settings: {
                            notifications: true
                        }
                    }
                },
                metadata: {
                    createdAt: '2024-10-31T12:00:00Z',
                    source: 'web'
                }
            };

            const actionConfig = {
                email: '{{action.0.user.profile.email}}',
                userId: '{{action.0.user.id}}',
                message: 'Welcome {{action.0.user.profile.name}}! Your account was created at {{action.0.metadata.createdAt}} via {{action.0.metadata.source}}.',
                enableNotifications: '{{action.0.user.profile.settings.notifications}}'
            };

            const context = {
                trigger: triggerData,
                config: {},
                action: { 0: action0Result }
            };

            const result = VariableReplacer.replace(actionConfig, context);

            expect(result).toEqual({
                email: 'new.user@example.com',
                userId: 'user-123',
                message: 'Welcome New User! Your account was created at 2024-10-31T12:00:00Z via web.',
                enableNotifications: 'true'
            });
        });
    });

    describe('Prebuilt Applet Variable Replacement', () => {
        test('should replace config variables in prebuilt applet template', () => {
            const prebuiltTriggerConfig = {
                repository: '{{config.repository}}',
                branch: '{{config.branch}}'
            };

            const prebuiltActionConfig = {
                botToken: '{{config.discordBotToken}}',
                userId: '{{config.discordUserId}}',
                message: 'GitHub Push Alert!\nRepository: {{trigger.repository}}\nBranch: {{trigger.branch}}\nCommits: {{trigger.commits}}\nPusher: {{trigger.pusher}}\n{{trigger.compareUrl}}'
            };

            const userConfiguration = {
                repository: 'octocat/Hello-World',
                branch: 'main',
                discordBotToken: 'BOT_TOKEN_ABC123',
                discordUserId: '123456789'
            };

            const triggerContext = {
                config: userConfiguration
            };

            const resolvedTriggerConfig = VariableReplacer.replace(prebuiltTriggerConfig, triggerContext);

            expect(resolvedTriggerConfig).toEqual({
                repository: 'octocat/Hello-World',
                branch: 'main'
            });

            const triggerData = {
                repository: 'octocat/Hello-World',
                branch: 'main',
                commits: 2,
                pusher: 'octocat',
                compareUrl: 'https://github.com/octocat/Hello-World/compare/abc...def'
            };

            const actionContext = {
                trigger: triggerData,
                config: userConfiguration
            };

            const resolvedActionConfig = VariableReplacer.replace(prebuiltActionConfig, actionContext);

            expect(resolvedActionConfig.botToken).toBe('BOT_TOKEN_ABC123');
            expect(resolvedActionConfig.userId).toBe('123456789');
            expect(resolvedActionConfig.message).toContain('Repository: octocat/Hello-World');
            expect(resolvedActionConfig.message).toContain('Branch: main');
            expect(resolvedActionConfig.message).toContain('Commits: 2');
        });

        test('should handle optional prebuilt applet configuration', () => {
            const prebuiltConfig = {
                repository: '{{config.repository}}',
                branch: '{{config.branch}}'
            };

            const userConfigWithOptional = {
                repository: 'myorg/myrepo',
                branch: 'develop'
            };

            const userConfigWithoutOptional = {
                repository: 'myorg/myrepo'
            };

            const context1 = {
                config: userConfigWithOptional
            };

            const result1 = VariableReplacer.replace(prebuiltConfig, context1);
            expect(result1.branch).toBe('develop');

            const context2 = {
                config: userConfigWithoutOptional
            };

            const result2 = VariableReplacer.replace(prebuiltConfig, context2);
            expect(result2.branch).toBe('{{config.branch}}');
        });
    });

    describe('Condition Evaluation with Variables', () => {
        test('should evaluate conditions on trigger data', () => {
            const triggerData = {
                priority: 'high',
                assignee: 'john.doe',
                labels: ['bug', 'urgent'],
                count: 150
            };

            const conditions = {
                conditions: [
                    { field: 'priority', operator: 'equals', value: 'high' },
                    { field: 'count', operator: 'greater_than', value: 100 }
                ]
            };

            const result = ConditionEvaluator.evaluate(conditions, triggerData);
            expect(result).toBe(true);
        });

        test('should evaluate conditions with variable-replaced values', () => {
            const triggerData = {
                status: 'pending',
                type: 'deployment',
                environment: 'production'
            };

            const conditions = {
                conditions: [
                    { field: 'status', operator: 'equals', value: 'pending' },
                    { field: 'environment', operator: 'equals', value: 'production' }
                ]
            };

            const configWithConditions = {
                webhook_url: '{{config.slackWebhook}}',
                message: '{{trigger.type}} to {{trigger.environment}} is {{trigger.status}}'
            };

            const userConfig = {
                slackWebhook: 'https://hooks.slack.com/services/T00/B00/XXX'
            };

            const passesConditions = ConditionEvaluator.evaluate(conditions, triggerData);
            expect(passesConditions).toBe(true);

            const context = {
                trigger: triggerData,
                config: userConfig
            };

            const replacedConfig = VariableReplacer.replace(configWithConditions, context);
            expect(replacedConfig.message).toBe('deployment to production is pending');
        });

        test('should handle complex nested conditions with variable replacement', () => {
            const triggerData = {
                event: {
                    type: 'pull_request',
                    action: 'opened',
                    pull_request: {
                        title: 'feat: add new feature',
                        base: {
                            ref: 'main'
                        },
                        user: {
                            login: 'contributor'
                        }
                    }
                }
            };

            const conditions = {
                conditions: [
                    { field: 'event.type', operator: 'equals', value: 'pull_request' },
                    { field: 'event.pull_request.base.ref', operator: 'equals', value: 'main' },
                    { field: 'event.pull_request.title', operator: 'contains', value: 'feat:' }
                ]
            };

            const passesConditions = ConditionEvaluator.evaluate(conditions, triggerData);
            expect(passesConditions).toBe(true);

            const actionConfig = {
                title: 'Review: {{trigger.event.pull_request.title}}',
                assignee: '{{trigger.event.pull_request.user.login}}',
                branch: '{{trigger.event.pull_request.base.ref}}'
            };

            const context = {
                trigger: triggerData,
                config: {}
            };

            const result = VariableReplacer.replace(actionConfig, context);
            expect(result).toEqual({
                title: 'Review: feat: add new feature',
                assignee: 'contributor',
                branch: 'main'
            });
        });
    });

    describe('Real-World Workflow Scenarios', () => {
        test('should handle Spotify -> Discord -> Twitter workflow', () => {
            const triggerData = {
                trackName: 'Bohemian Rhapsody',
                artistName: 'Queen',
                albumName: 'A Night at the Opera',
                trackUrl: 'https://open.spotify.com/track/xyz',
                albumArt: 'https://i.scdn.co/image/album.jpg'
            };

            const userConfig = {
                discordChannelId: '987654321',
                twitterApiKey: 'TWITTER_KEY'
            };

            const action0Config = {
                channelId: '{{config.discordChannelId}}',
                message: 'New music saved!\n{{trigger.trackName}} by {{trigger.artistName}}\n{{trigger.trackUrl}}'
            };

            const context0 = {
                trigger: triggerData,
                config: userConfig
            };

            const action0Result = VariableReplacer.replace(action0Config, context0);
            expect(action0Result.message).toContain('Bohemian Rhapsody by Queen');

            const mockDiscordResponse = {
                messageId: 'msg-123',
                channelId: '987654321',
                timestamp: '2024-10-31T12:00:00Z'
            };

            const action1Config = {
                apiKey: '{{config.twitterApiKey}}',
                tweetText: 'Just saved {{trigger.trackName}} by {{trigger.artistName}} on Spotify! {{trigger.trackUrl}}\nDiscord: https://discord.com/channels/server/{{action.0.channelId}}/{{action.0.messageId}}'
            };

            const context1 = {
                trigger: triggerData,
                config: userConfig,
                action: {
                    0: mockDiscordResponse
                }
            };

            const action1Result = VariableReplacer.replace(action1Config, context1);
            expect(action1Result.tweetText).toContain('Just saved Bohemian Rhapsody by Queen');
            expect(action1Result.tweetText).toContain('Discord: https://discord.com/channels/server/987654321/msg-123');
        });

        test('should handle GitHub Issue -> Linear Task -> Slack Notification workflow', () => {
            const triggerData = {
                issueNumber: 42,
                issueTitle: 'Critical security vulnerability',
                issueBody: 'CVE-2024-12345 affects our API',
                issueUrl: 'https://github.com/company/api/issues/42',
                author: 'security-bot',
                labels: ['security', 'critical']
            };

            const userConfig = {
                linearTeamId: 'TEAM-SEC',
                slackChannelId: 'C-SECURITY'
            };

            const action0Config = {
                teamId: '{{config.linearTeamId}}',
                title: '{{trigger.issueTitle}}',
                description: 'GitHub Issue #{{trigger.issueNumber}}\n{{trigger.issueBody}}\n\nOriginal: {{trigger.issueUrl}}',
                priority: 'urgent',
                labels: ['github', 'security']
            };

            const context0 = {
                trigger: triggerData,
                config: userConfig
            };

            const action0Result = VariableReplacer.replace(action0Config, context0);
            expect(action0Result.title).toBe('Critical security vulnerability');
            expect(action0Result.description).toContain('GitHub Issue #42');

            const mockLinearResponse = {
                id: 'LINEAR-999',
                url: 'https://linear.app/company/issue/LINEAR-999',
                identifier: 'SEC-999'
            };

            const action1Config = {
                channelId: '{{config.slackChannelId}}',
                message: ':rotating_light: Security Alert :rotating_light:\n\nGitHub: {{trigger.issueTitle}}\nIssue: {{trigger.issueUrl}}\n\nLinear task created: {{action.0.url}}\nTask ID: {{action.0.identifier}}\n\nReported by: {{trigger.author}}'
            };

            const context1 = {
                trigger: triggerData,
                config: userConfig,
                action: {
                    0: mockLinearResponse
                }
            };

            const action1Result = VariableReplacer.replace(action1Config, context1);
            expect(action1Result.message).toContain('GitHub: Critical security vulnerability');
            expect(action1Result.message).toContain('Linear task created: https://linear.app/company/issue/LINEAR-999');
            expect(action1Result.message).toContain('Task ID: SEC-999');
            expect(action1Result.message).toContain('Reported by: security-bot');
        });

        test('should handle Reddit Post -> Sentiment Analysis -> Discord workflow', () => {
            const triggerData = {
                postId: 't3_abc123',
                postTitle: 'Amazing new feature suggestion',
                postBody: 'It would be great if we could...',
                postUrl: 'https://reddit.com/r/suggestions/comments/abc123',
                author: 'reddit_user',
                subreddit: 'suggestions',
                score: 150,
                numComments: 23
            };

            const userConfig = {
                sentimentApiKey: 'SENTIMENT_KEY',
                discordWebhook: 'https://discord.com/api/webhooks/123/abc'
            };

            const mockSentimentResponse = {
                sentiment: 'positive',
                score: 0.85,
                confidence: 0.92,
                keywords: ['amazing', 'great', 'feature']
            };

            const action1Config = {
                webhookUrl: '{{config.discordWebhook}}',
                embed: {
                    title: '{{trigger.postTitle}}',
                    description: '{{trigger.postBody}}',
                    url: '{{trigger.postUrl}}',
                    color: 5814783,
                    fields: [
                        {
                            name: 'Author',
                            value: 'u/{{trigger.author}}',
                            inline: true
                        },
                        {
                            name: 'Subreddit',
                            value: 'r/{{trigger.subreddit}}',
                            inline: true
                        },
                        {
                            name: 'Score',
                            value: '{{trigger.score}} ({{trigger.numComments}} comments)',
                            inline: true
                        },
                        {
                            name: 'Sentiment Analysis',
                            value: '{{action.0.sentiment}} ({{action.0.score}})',
                            inline: false
                        }
                    ]
                }
            };

            const context = {
                trigger: triggerData,
                config: userConfig,
                action: {
                    0: mockSentimentResponse
                }
            };

            const result = VariableReplacer.replace(action1Config, context);
            expect(result.embed.title).toBe('Amazing new feature suggestion');
            expect(result.embed.fields[0].value).toBe('u/reddit_user');
            expect(result.embed.fields[1].value).toBe('r/suggestions');
            expect(result.embed.fields[2].value).toBe('150 (23 comments)');
            expect(result.embed.fields[3].value).toBe('positive (0.85)');
        });
    });

    describe('Edge Cases and Error Handling', () => {
        test('should handle missing trigger data gracefully', () => {
            const actionConfig = {
                title: '{{trigger.title}}',
                body: '{{trigger.body}}',
                assignee: '{{trigger.assignee}}'
            };

            const context = {
                trigger: {},
                config: {}
            };

            const result = VariableReplacer.replace(actionConfig, context);
            expect(result.title).toBe('{{trigger.title}}');
            expect(result.body).toBe('{{trigger.body}}');
        });

        test('should handle missing action results', () => {
            const actionConfig = {
                message: 'Issue: {{action.0.issueUrl}}\nTask: {{action.1.taskUrl}}'
            };

            const context = {
                trigger: {},
                config: {},
                action: {}
            };

            const result = VariableReplacer.replace(actionConfig, context);
            expect(result.message).toBe('Issue: {{action.0.issueUrl}}\nTask: {{action.1.taskUrl}}');
        });

        test('should handle partial action results', () => {
            const actionConfig = {
                message: 'First: {{action.0.value}}\nSecond: {{action.1.value}}'
            };

            const context = {
                trigger: {},
                config: {},
                action: {
                    0: { value: 'exists' }
                }
            };

            const result = VariableReplacer.replace(actionConfig, context);
            expect(result.message).toBe('First: exists\nSecond: {{action.1.value}}');
        });

        test('should handle arrays in action results', () => {
            const actionConfig = {
                tags: '{{action.0.tags}}',
                firstTag: '{{action.0.tags.0}}',
                secondTag: '{{action.0.tags.1}}'
            };

            const context = {
                trigger: {},
                config: {},
                action: {
                    0: {
                        tags: ['urgent', 'bug', 'frontend']
                    }
                }
            };

            const result = VariableReplacer.replace(actionConfig, context);
            expect(result.firstTag).toBe('urgent');
            expect(result.secondTag).toBe('bug');
        });
    });
});
