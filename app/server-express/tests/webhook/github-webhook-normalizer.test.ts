/**
 * GitHub Webhook Normalizer Tests
 *
 * Tests for normalizing GitHub webhook payloads into standardized format
 */

import { GitHubWebhookNormalizer } from '../../src/config/providers/github/github/webhook-normalizer';

describe('GitHubWebhookNormalizer', () => {
    let normalizer: GitHubWebhookNormalizer;

    beforeEach(() => {
        normalizer = new GitHubWebhookNormalizer();
    });

    describe('Push Event Normalization', () => {
        test('should normalize push webhook payload', () => {
            const payload = {
                ref: 'refs/heads/main',
                repository: {
                    full_name: 'octocat/Hello-World'
                },
                pusher: {
                    name: 'octocat',
                    email: 'octocat@github.com'
                },
                commits: [
                    { id: 'abc123', message: 'feat: add feature' },
                    { id: 'def456', message: 'fix: bug fix' }
                ],
                compare: 'https://github.com/octocat/Hello-World/compare/abc...def',
                head_commit: {
                    message: 'feat: add feature',
                    url: 'https://github.com/octocat/Hello-World/commit/abc123',
                    author: {
                        name: 'John Doe'
                    }
                }
            };

            const result = normalizer.normalize('push', payload);

            expect(result).toEqual({
                repository: 'octocat/Hello-World',
                branch: 'main',
                commits: 2,
                pusher: 'octocat',
                pusherEmail: 'octocat@github.com',
                compareUrl: 'https://github.com/octocat/Hello-World/compare/abc...def',
                headCommitMessage: 'feat: add feature',
                headCommitAuthor: 'John Doe',
                headCommitUrl: 'https://github.com/octocat/Hello-World/commit/abc123'
            });
        });

        test('should handle push to feature branch', () => {
            const payload = {
                ref: 'refs/heads/feature/new-ui',
                repository: {
                    full_name: 'company/project'
                },
                pusher: {
                    name: 'developer'
                },
                commits: [{ id: 'abc' }],
                head_commit: {
                    message: 'work in progress'
                }
            };

            const result = normalizer.normalize('new_push', payload);

            expect(result.branch).toBe('feature/new-ui');
            expect(result.repository).toBe('company/project');
            expect(result.commits).toBe(1);
        });

        test('should handle empty commits array', () => {
            const payload = {
                ref: 'refs/heads/main',
                repository: { full_name: 'user/repo' },
                pusher: { name: 'user' },
                commits: []
            };

            const result = normalizer.normalize('push', payload);

            expect(result.commits).toBe(0);
        });

        test('should handle missing optional fields', () => {
            const payload = {
                ref: 'refs/heads/develop',
                repository: { full_name: 'test/repo' },
                pusher: { name: 'test' },
                commits: [{ id: '123' }]
            };

            const result = normalizer.normalize('push', payload);

            expect(result.compareUrl).toBeNull();
            expect(result.headCommitMessage).toBeNull();
            expect(result.pusherEmail).toBeNull();
        });
    });

    describe('Star Event Normalization', () => {
        test('should normalize star webhook payload', () => {
            const payload = {
                action: 'created',
                repository: {
                    full_name: 'octocat/Hello-World',
                    stargazers_count: 1042,
                    html_url: 'https://github.com/octocat/Hello-World'
                },
                sender: {
                    login: 'stargazer',
                    avatar_url: 'https://avatars.githubusercontent.com/u/123'
                }
            };

            const result = normalizer.normalize('star', payload);

            expect(result).toEqual({
                repository: 'octocat/Hello-World',
                action: 'created',
                starrer: 'stargazer',
                starrerAvatar: 'https://avatars.githubusercontent.com/u/123',
                stars: 1042,
                repositoryUrl: 'https://github.com/octocat/Hello-World'
            });
        });

        test('should handle star removal', () => {
            const payload = {
                action: 'deleted',
                repository: {
                    full_name: 'user/repo',
                    stargazers_count: 99
                },
                sender: {
                    login: 'unstarrer'
                }
            };

            const result = normalizer.normalize('star', payload);

            expect(result.action).toBe('deleted');
            expect(result.stars).toBe(99);
        });
    });

    describe('Pull Request Event Normalization', () => {
        test('should normalize pull request opened', () => {
            const payload = {
                action: 'opened',
                repository: {
                    full_name: 'octocat/Hello-World'
                },
                pull_request: {
                    number: 42,
                    title: 'Add new feature',
                    html_url: 'https://github.com/octocat/Hello-World/pull/42',
                    user: {
                        login: 'contributor'
                    },
                    head: {
                        ref: 'feature/new-feature'
                    },
                    base: {
                        ref: 'main'
                    },
                    merged: false
                }
            };

            const result = normalizer.normalize('pull_request', payload);

            expect(result).toEqual({
                repository: 'octocat/Hello-World',
                action: 'opened',
                number: 42,
                title: 'Add new feature',
                author: 'contributor',
                sourceBranch: 'feature/new-feature',
                targetBranch: 'main',
                url: 'https://github.com/octocat/Hello-World/pull/42',
                merged: false
            });
        });

        test('should handle merged pull request', () => {
            const payload = {
                action: 'closed',
                repository: { full_name: 'company/api' },
                pull_request: {
                    number: 100,
                    title: 'Production hotfix',
                    user: { login: 'maintainer' },
                    head: { ref: 'hotfix' },
                    base: { ref: 'production' },
                    merged: true,
                    html_url: 'https://github.com/company/api/pull/100'
                }
            };

            const result = normalizer.normalize('pull_request', payload);

            expect(result.merged).toBe(true);
            expect(result.action).toBe('closed');
            expect(result.targetBranch).toBe('production');
        });

        test('should handle PR review actions', () => {
            const payload = {
                action: 'review_requested',
                repository: { full_name: 'team/project' },
                pull_request: {
                    number: 15,
                    title: 'Fix bug',
                    user: { login: 'dev1' },
                    head: { ref: 'bugfix' },
                    base: { ref: 'develop' },
                    html_url: 'https://github.com/team/project/pull/15'
                }
            };

            const result = normalizer.normalize('pull_request', payload);

            expect(result.action).toBe('review_requested');
        });
    });

    describe('Issue Event Normalization', () => {
        test('should normalize issue opened', () => {
            const payload = {
                action: 'opened',
                repository: {
                    full_name: 'octocat/Hello-World'
                },
                issue: {
                    number: 123,
                    title: 'Bug: Application crashes',
                    body: 'When clicking the submit button...',
                    html_url: 'https://github.com/octocat/Hello-World/issues/123',
                    state: 'open',
                    user: {
                        login: 'bug-reporter'
                    },
                    labels: [
                        { name: 'bug' },
                        { name: 'high-priority' }
                    ]
                }
            };

            const result = normalizer.normalize('issues', payload);

            expect(result).toEqual({
                repository: 'octocat/Hello-World',
                action: 'opened',
                number: 123,
                title: 'Bug: Application crashes',
                body: 'When clicking the submit button...',
                author: 'bug-reporter',
                labels: ['bug', 'high-priority'],
                url: 'https://github.com/octocat/Hello-World/issues/123',
                state: 'open'
            });
        });

        test('should handle issue with no labels', () => {
            const payload = {
                action: 'opened',
                repository: { full_name: 'user/repo' },
                issue: {
                    number: 1,
                    title: 'Question',
                    user: { login: 'user' },
                    html_url: 'https://github.com/user/repo/issues/1',
                    state: 'open',
                    labels: []
                }
            };

            const result = normalizer.normalize('issues', payload);

            expect(result.labels).toEqual([]);
        });

        test('should handle issue closed', () => {
            const payload = {
                action: 'closed',
                repository: { full_name: 'project/repo' },
                issue: {
                    number: 42,
                    title: 'Completed feature',
                    body: 'Feature is now complete',
                    user: { login: 'maintainer' },
                    html_url: 'https://github.com/project/repo/issues/42',
                    state: 'closed',
                    labels: [{ name: 'enhancement' }, { name: 'completed' }]
                }
            };

            const result = normalizer.normalize('issues', payload);

            expect(result.action).toBe('closed');
            expect(result.state).toBe('closed');
            expect(result.labels).toEqual(['enhancement', 'completed']);
        });

        test('should handle issue assigned', () => {
            const payload = {
                action: 'assigned',
                repository: { full_name: 'team/app' },
                issue: {
                    number: 99,
                    title: 'Investigate performance issue',
                    user: { login: 'reporter' },
                    html_url: 'https://github.com/team/app/issues/99',
                    state: 'open'
                }
            };

            const result = normalizer.normalize('issues', payload);

            expect(result.action).toBe('assigned');
        });
    });

    describe('Unknown Event Handling', () => {
        test('should return raw payload for unknown event', () => {
            const payload = {
                custom: 'data',
                nested: {
                    value: 123
                }
            };

            const result = normalizer.normalize('unknown_event', payload);

            expect(result).toEqual(payload);
        });

        test('should not modify payload for unsupported event', () => {
            const payload = {
                action: 'created',
                repository: { name: 'test' },
                someField: 'someValue'
            };

            const result = normalizer.normalize('fork', payload);

            expect(result).toBe(payload);
        });
    });

    describe('Edge Cases', () => {
        test('should handle null values in nested paths', () => {
            const payload = {
                ref: null,
                repository: null,
                pusher: null,
                commits: null
            };

            const result = normalizer.normalize('push', payload);

            expect(result.repository).toBeNull();
            expect(result.branch).toBe('');
            expect(result.commits).toBe(0);
        });

        test('should handle undefined repository', () => {
            const payload = {
                pull_request: {
                    number: 1,
                    title: 'Test'
                }
            };

            const result = normalizer.normalize('pull_request', payload);

            expect(result.repository).toBeNull();
        });

        test('should handle deeply nested missing values', () => {
            const payload = {
                pull_request: {
                    number: 42
                }
            };

            const result = normalizer.normalize('pull_request', payload);

            expect(result.author).toBeNull();
            expect(result.sourceBranch).toBeNull();
            expect(result.targetBranch).toBeNull();
        });

        test('should handle empty payload', () => {
            const payload = {};

            const result = normalizer.normalize('push', payload);

            expect(result.repository).toBeNull();
            expect(result.commits).toBe(0);
        });
    });
});
