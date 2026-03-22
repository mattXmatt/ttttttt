/**
 * Test Fixtures
 *
 * Reusable test data for common scenarios across test suites
 */

export const TestFixtures = {
    /**
     * OAuth User Data Fixtures
     */
    oauthUsers: {
        discord: {
            complete: {
                id: '123456789',
                username: 'testuser',
                discriminator: '1234',
                global_name: 'Test User',
                email: 'test@example.com',
                avatar: 'abc123def456'
            },
            minimal: {
                id: '987654321',
                username: 'minimal_user',
                discriminator: '0'
            }
        },
        github: {
            complete: {
                id: 12345,
                login: 'testuser',
                name: 'Test User',
                email: 'test@github.com',
                avatar_url: 'https://avatars.githubusercontent.com/u/12345'
            },
            minimal: {
                id: 54321,
                login: 'minimal_user'
            }
        },
        spotify: {
            complete: {
                id: 'spotify123',
                display_name: 'Test User',
                email: 'test@spotify.com',
                images: [
                    { url: 'https://i.scdn.co/image/abc123' }
                ]
            },
            minimal: {
                id: 'spotify456',
                images: []
            }
        },
        google: {
            complete: {
                id: 'google123',
                email: 'test@gmail.com',
                name: 'Test User',
                given_name: 'Test',
                family_name: 'User',
                picture: 'https://lh3.googleusercontent.com/a/abc123'
            },
            minimal: {
                id: 'google456',
                email: 'minimal@gmail.com'
            }
        }
    },

    /**
     * Trigger Data Fixtures
     */
    triggerData: {
        spotify: {
            trackSaved: {
                trackName: 'The Summoning',
                artistName: 'Sleep Token',
                albumName: 'Take Me Back to Eden',
                savedAt: '2024-10-31T15:30:00Z'
            }
        },
        github: {
            push: {
                repoName: 'area-project',
                branch: 'main',
                commitMessage: 'feat: add new feature',
                commitSha: 'abc123def456',
                pusherName: 'john-doe'
            }
        },
        twitch: {
            streamLive: {
                streamerName: 'awesome_streamer',
                streamTitle: 'Speedrunning Dark Souls',
                gameTitle: 'Dark Souls',
                viewerCount: 1234
            }
        },
        discord: {
            newMessage: {
                channelName: 'general',
                content: 'Hello World!',
                author: {
                    name: 'TestUser',
                    bot: false
                }
            }
        }
    },

    /**
     * Action Configuration Fixtures
     */
    actionConfigs: {
        discord: {
            sendMessage: {
                channelId: '123456789',
                message: 'Test message'
            }
        },
        github: {
            createIssue: {
                repo: 'owner/repo',
                title: 'Test Issue',
                body: 'Issue description'
            }
        },
        linear: {
            createIssue: {
                teamId: 'team-123',
                title: 'Test Issue',
                description: 'Issue description'
            }
        }
    },

    /**
     * OAuth Connection Fixtures
     */
    connections: {
        discord: {
            accessToken: 'discord_access_token_123',
            refreshToken: 'discord_refresh_token_123',
            provider: 'discord'
        },
        github: {
            accessToken: 'github_access_token_123',
            refreshToken: 'github_refresh_token_123',
            provider: 'github'
        },
        spotify: {
            accessToken: 'spotify_access_token_123',
            refreshToken: 'spotify_refresh_token_123',
            provider: 'spotify'
        }
    },

    /**
     * Variable Replacement Contexts
     */
    variableContexts: {
        simple: {
            trigger: { value: 'test' },
            config: { setting: 'config_value' }
        },
        nested: {
            trigger: {
                user: {
                    name: 'John Doe',
                    email: 'john@example.com'
                }
            },
            config: {
                notification: {
                    enabled: true
                }
            }
        },
        withActions: {
            trigger: { title: 'Test' },
            config: { channel: '123' },
            action: {
                0: { issueId: 'ISSUE-42', issueUrl: 'https://example.com/issue/42' },
                1: { commentId: '100' }
            }
        }
    },

    /**
     * Condition Fixtures
     */
    conditions: {
        simple: {
            equals: {
                conditions: [
                    { field: 'status', operator: 'equals', value: 'active' }
                ]
            },
            contains: {
                conditions: [
                    { field: 'message', operator: 'contains', value: 'urgent' }
                ]
            },
            greaterThan: {
                conditions: [
                    { field: 'count', operator: 'greater_than', value: 100 }
                ]
            }
        },
        complex: {
            multipleConditions: {
                conditions: [
                    { field: 'status', operator: 'equals', value: 'active' },
                    { field: 'priority', operator: 'greater_than', value: 5 },
                    { field: 'assignee', operator: 'not_equals', value: '' }
                ]
            }
        }
    },

    /**
     * Event Fixtures
     */
    events: {
        trigger: {
            type: 'TRIGGER',
            service: { name: 'spotify' },
            name: 'new_track_saved',
            pollInterval: 60
        },
        action: {
            type: 'ACTION',
            service: { name: 'discord' },
            name: 'send_message'
        }
    },

    /**
     * Password Validation Test Cases
     */
    passwords: {
        valid: [
            'Password123',
            'ValidPass1',
            'MyP@ssw0rd',
            'Test1234',
            'Aa1bcdef'
        ],
        invalid: {
            tooShort: 'Pass1',
            noUppercase: 'password123',
            noLowercase: 'PASSWORD123',
            noNumber: 'PasswordOnly'
        }
    }
};
