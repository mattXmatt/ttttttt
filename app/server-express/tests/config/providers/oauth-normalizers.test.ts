import { DiscordUserInfoNormalizer } from '../../../src/config/providers/discord/oauth-userinfo-normalizer';
import { GitHubUserInfoNormalizer } from '../../../src/config/providers/github/oauth-userinfo-normalizer';
import { SpotifyUserInfoNormalizer } from '../../../src/config/providers/spotify/oauth-userinfo-normalizer';
import { GoogleUserInfoNormalizer } from '../../../src/config/providers/google/oauth-userinfo-normalizer';
import { NotionUserInfoNormalizer } from '../../../src/config/providers/notion/oauth-userinfo-normalizer';

describe('OAuth User Info Normalizers', () => {
    describe('DiscordUserInfoNormalizer', () => {
        let normalizer: DiscordUserInfoNormalizer;

        beforeEach(() => {
            normalizer = new DiscordUserInfoNormalizer();
        });

        test('should normalize Discord user with discriminator', () => {
            const userData = {
                id: '123456789',
                username: 'john_doe',
                discriminator: '1234',
                global_name: 'John Doe',
                email: 'john@example.com',
                avatar: 'abc123def456'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '123456789',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://cdn.discordapp.com/avatars/123456789/abc123def456.png',
                provider: 'discord'
            });
        });

        test('should normalize Discord user without discriminator (new system)', () => {
            const userData = {
                id: '987654321',
                username: 'jane_smith',
                discriminator: '0',
                global_name: 'Jane Smith',
                email: 'jane@example.com',
                avatar: 'xyz789'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '987654321',
                email: 'jane@example.com',
                name: 'Jane Smith',
                firstName: 'Jane',
                lastName: 'Smith',
                avatar: 'https://cdn.discordapp.com/avatars/987654321/xyz789.png',
                provider: 'discord'
            });
        });

        test('should handle missing global_name', () => {
            const userData = {
                id: '111222333',
                username: 'test_user',
                discriminator: '5678',
                email: 'test@example.com',
                avatar: 'avatar123'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '111222333',
                email: 'test@example.com',
                name: 'test_user#5678',
                firstName: 'test_user',
                lastName: '',
                avatar: 'https://cdn.discordapp.com/avatars/111222333/avatar123.png',
                provider: 'discord'
            });
        });

        test('should handle missing avatar', () => {
            const userData = {
                id: '444555666',
                username: 'no_avatar',
                discriminator: '0',
                global_name: 'No Avatar User',
                email: 'noavatar@example.com'
            };

            const result = normalizer.normalize(userData);

            expect(result.avatar).toBeUndefined();
        });

        test('should handle single word global_name', () => {
            const userData = {
                id: '777888999',
                username: 'singlename',
                discriminator: '0',
                global_name: 'Madonna',
                email: 'madonna@example.com',
                avatar: 'avatar456'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '777888999',
                email: 'madonna@example.com',
                name: 'Madonna',
                firstName: 'Madonna',
                lastName: '',
                avatar: 'https://cdn.discordapp.com/avatars/777888999/avatar456.png',
                provider: 'discord'
            });
        });

        test('should handle three-word global_name', () => {
            const userData = {
                id: '123123123',
                username: 'user',
                discriminator: '0',
                global_name: 'Mary Jane Watson',
                email: 'mary@example.com',
                avatar: 'avatar789'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '123123123',
                email: 'mary@example.com',
                name: 'Mary Jane Watson',
                firstName: 'Mary',
                lastName: 'Jane Watson',
                avatar: 'https://cdn.discordapp.com/avatars/123123123/avatar789.png',
                provider: 'discord'
            });
        });

        test('should handle missing email', () => {
            const userData = {
                id: '999888777',
                username: 'no_email',
                discriminator: '0',
                global_name: 'No Email User',
                avatar: 'avatar999'
            };

            const result = normalizer.normalize(userData);

            expect(result.email).toBeNull();
        });

        test('should handle empty userData object', () => {
            const userData = {};
            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: null,
                email: null,
                name: null,
                firstName: null,
                lastName: '',
                avatar: undefined,
                provider: 'discord'
            });
        });
    });

    describe('GitHubUserInfoNormalizer', () => {
        let normalizer: GitHubUserInfoNormalizer;

        beforeEach(() => {
            normalizer = new GitHubUserInfoNormalizer();
        });

        test('should normalize GitHub user with full name', () => {
            const userData = {
                id: 12345678,
                login: 'johndoe',
                name: 'John Doe',
                email: 'john@example.com',
                avatar_url: 'https://avatars.githubusercontent.com/u/12345678'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '12345678',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://avatars.githubusercontent.com/u/12345678',
                provider: 'github'
            });
        });

        test('should use login when name is missing', () => {
            const userData = {
                id: 87654321,
                login: 'janesmith',
                email: 'jane@example.com',
                avatar_url: 'https://avatars.githubusercontent.com/u/87654321'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '87654321',
                email: 'jane@example.com',
                name: 'janesmith',
                firstName: 'janesmith',
                lastName: '',
                avatar: 'https://avatars.githubusercontent.com/u/87654321',
                provider: 'github'
            });
        });

        test('should handle single word name', () => {
            const userData = {
                id: 11111111,
                login: 'cher',
                name: 'Cher',
                email: 'cher@example.com',
                avatar_url: 'https://avatars.githubusercontent.com/u/11111111'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '11111111',
                email: 'cher@example.com',
                name: 'Cher',
                firstName: 'Cher',
                lastName: '',
                avatar: 'https://avatars.githubusercontent.com/u/11111111',
                provider: 'github'
            });
        });

        test('should handle three-word name', () => {
            const userData = {
                id: 22222222,
                login: 'maryjane',
                name: 'Mary Jane Watson',
                email: 'mary@example.com',
                avatar_url: 'https://avatars.githubusercontent.com/u/22222222'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '22222222',
                email: 'mary@example.com',
                name: 'Mary Jane Watson',
                firstName: 'Mary',
                lastName: 'Jane Watson',
                avatar: 'https://avatars.githubusercontent.com/u/22222222',
                provider: 'github'
            });
        });

        test('should handle missing email', () => {
            const userData = {
                id: 33333333,
                login: 'noemail',
                name: 'No Email User',
                avatar_url: 'https://avatars.githubusercontent.com/u/33333333'
            };

            const result = normalizer.normalize(userData);

            expect(result.email).toBeNull();
        });

        test('should handle missing avatar_url', () => {
            const userData = {
                id: 44444444,
                login: 'noavatar',
                name: 'No Avatar User',
                email: 'noavatar@example.com'
            };

            const result = normalizer.normalize(userData);

            expect(result.avatar).toBeNull();
        });

        test('should convert numeric id to string', () => {
            const userData = {
                id: 99999999,
                login: 'numericid',
                name: 'Numeric ID User',
                email: 'numeric@example.com',
                avatar_url: 'https://avatars.githubusercontent.com/u/99999999'
            };

            const result = normalizer.normalize(userData);

            expect(typeof result.id).toBe('string');
            expect(result.id).toBe('99999999');
        });

        test('should handle empty userData object', () => {
            const userData = {};
            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '',
                email: null,
                name: null,
                firstName: null,
                lastName: '',
                avatar: null,
                provider: 'github'
            });
        });

        test('should handle null values in userData', () => {
            const userData = {
                id: 55555555,
                login: 'nulluser',
                name: null,
                email: null,
                avatar_url: null
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '55555555',
                email: null,
                name: 'nulluser',
                firstName: 'nulluser',
                lastName: '',
                avatar: null,
                provider: 'github'
            });
        });
    });

    describe('SpotifyUserInfoNormalizer', () => {
        let normalizer: SpotifyUserInfoNormalizer;

        beforeEach(() => {
            normalizer = new SpotifyUserInfoNormalizer();
        });

        test('should normalize Spotify user with display name', () => {
            const userData = {
                id: 'spotify123',
                display_name: 'John Doe',
                email: 'john@spotify.com',
                images: [
                    { url: 'https://i.scdn.co/image/abc123' }
                ]
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'spotify123',
                email: 'john@spotify.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://i.scdn.co/image/abc123',
                provider: 'spotify'
            });
        });

        test('should use id when display_name is missing', () => {
            const userData = {
                id: 'user456',
                email: 'user@example.com',
                images: []
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('user456');
            expect(result.firstName).toBe('user456');
            expect(result.lastName).toBe('');
        });

        test('should handle no images', () => {
            const userData = {
                id: 'user999',
                display_name: 'No Image User',
                images: []
            };

            const result = normalizer.normalize(userData);

            expect(result.avatar).toBeUndefined();
        });
    });

    describe('GoogleUserInfoNormalizer', () => {
        let normalizer: GoogleUserInfoNormalizer;

        beforeEach(() => {
            normalizer = new GoogleUserInfoNormalizer();
        });

        test('should normalize Google user info', () => {
            const userData = {
                id: 'google123',
                email: 'john@gmail.com',
                name: 'John Doe',
                given_name: 'John',
                family_name: 'Doe',
                picture: 'https://lh3.googleusercontent.com/a/abc123'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'google123',
                email: 'john@gmail.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://lh3.googleusercontent.com/a/abc123',
                provider: 'google'
            });
        });

        test('should handle missing optional fields', () => {
            const userData = {
                id: 'google456',
                email: 'user@gmail.com'
            };

            const result = normalizer.normalize(userData);

            expect(result.id).toBe('google456');
            expect(result.email).toBe('user@gmail.com');
            expect(result.provider).toBe('google');
        });
    });

    describe('NotionUserInfoNormalizer', () => {
        let normalizer: NotionUserInfoNormalizer;

        beforeEach(() => {
            normalizer = new NotionUserInfoNormalizer();
        });

        test('should normalize Notion user with name', () => {
            const userData = {
                id: 'notion123',
                name: 'John Doe',
                person: {
                    email: 'john@example.com'
                },
                avatar_url: 'https://notion.so/image/abc123'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'notion123',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://notion.so/image/abc123',
                provider: 'notion'
            });
        });

        test('should use email when name is missing', () => {
            const userData = {
                id: 'notion456',
                person: {
                    email: 'user@example.com'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('user@example.com');
            expect(result.firstName).toBe('user');
        });
    });

    describe('LinearUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const LinearNormalizer = require('../../../src/config/providers/linear/oauth-userinfo-normalizer').LinearUserInfoNormalizer;
            normalizer = new LinearNormalizer();
        });

        test('should normalize Linear user with full data', () => {
            const userData = {
                data: {
                    viewer: {
                        id: 'linear123',
                        name: 'John Doe',
                        displayName: 'John D',
                        email: 'john@example.com',
                        avatarUrl: 'https://linear.app/avatar.png'
                    }
                }
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'linear123',
                email: 'john@example.com',
                name: 'John D',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://linear.app/avatar.png',
                provider: 'linear'
            });
        });

        test('should use name when displayName is missing', () => {
            const userData = {
                data: {
                    viewer: {
                        id: 'linear456',
                        name: 'Jane Smith',
                        email: 'jane@example.com'
                    }
                }
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('Jane Smith');
            expect(result.firstName).toBe('Jane');
            expect(result.lastName).toBe('Smith');
        });
    });

    describe('TwitchUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const TwitchNormalizer = require('../../../src/config/providers/twitch/oauth-userinfo-normalizer').TwitchUserInfoNormalizer;
            normalizer = new TwitchNormalizer();
        });

        test('should normalize Twitch user with display name', () => {
            const userData = {
                data: [{
                    id: 'twitch123',
                    login: 'johndoe',
                    display_name: 'John Doe',
                    email: 'john@example.com',
                    profile_image_url: 'https://static-cdn.jtvnw.net/avatar.jpg'
                }]
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'twitch123',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://static-cdn.jtvnw.net/avatar.jpg',
                provider: 'twitch'
            });
        });

        test('should use login when display_name is missing', () => {
            const userData = {
                data: [{
                    id: 'twitch456',
                    login: 'streamer123',
                    email: 'streamer@example.com'
                }]
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('streamer123');
            expect(result.firstName).toBe('streamer123');
            expect(result.lastName).toBe('');
        });
    });

    describe('RedditUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const RedditNormalizer = require('../../../src/config/providers/reddit/oauth-userinfo-normalizer').RedditUserInfoNormalizer;
            normalizer = new RedditNormalizer();
        });

        test('should normalize Reddit user with icon_img', () => {
            const userData = {
                id: 'reddit123',
                name: 'redditor',
                email: 'user@reddit.com',
                icon_img: 'https://www.redditstatic.com/avatar.png'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'reddit123',
                email: 'user@reddit.com',
                name: 'redditor',
                firstName: 'redditor',
                lastName: '',
                avatar: 'https://www.redditstatic.com/avatar.png',
                provider: 'reddit'
            });
        });

        test('should use snoovatar_img as fallback avatar', () => {
            const userData = {
                id: 'reddit456',
                name: 'user',
                snoovatar_img: 'https://www.redditstatic.com/snoovatar.png'
            };

            const result = normalizer.normalize(userData);

            expect(result.avatar).toBe('https://www.redditstatic.com/snoovatar.png');
        });
    });

    describe('SlackUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const SlackNormalizer = require('../../../src/config/providers/slack/oauth-userinfo-normalizer').SlackUserInfoNormalizer;
            normalizer = new SlackNormalizer();
        });

        test('should normalize Slack user with name', () => {
            const userData = {
                user: {
                    id: 'U123ABC',
                    name: 'johndoe',
                    real_name: 'John Doe',
                    email: 'john@example.com',
                    image_192: 'https://slack.com/avatar.png'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'U123ABC',
                email: 'john@example.com',
                name: 'johndoe',
                firstName: 'johndoe',
                lastName: '',
                avatar: 'https://slack.com/avatar.png',
                provider: 'slack'
            });
        });

        test('should use real_name as fallback', () => {
            const userData = {
                user: {
                    id: 'U456DEF',
                    real_name: 'Jane Smith',
                    email: 'jane@example.com'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('Jane Smith');
            expect(result.firstName).toBe('Jane');
            expect(result.lastName).toBe('Smith');
        });
    });

    describe('GitLabUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const GitLabNormalizer = require('../../../src/config/providers/gitlab/oauth-userinfo-normalizer').GitLabUserInfoNormalizer;
            normalizer = new GitLabNormalizer();
        });

        test('should normalize GitLab user with full name', () => {
            const userData = {
                id: 123,
                username: 'johndoe',
                name: 'John Doe',
                email: 'john@gitlab.com',
                avatar_url: 'https://gitlab.com/avatar.png'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '123',
                email: 'john@gitlab.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://gitlab.com/avatar.png',
                provider: 'gitlab'
            });
        });

        test('should use username when name is missing', () => {
            const userData = {
                id: 456,
                username: 'janesmith',
                email: 'jane@gitlab.com'
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('janesmith');
            expect(result.firstName).toBe('janesmith');
            expect(result.lastName).toBe('');
        });
    });

    describe('MicrosoftUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const MicrosoftNormalizer = require('../../../src/config/providers/microsoft/oauth-userinfo-normalizer').MicrosoftUserInfoNormalizer;
            normalizer = new MicrosoftNormalizer();
        });

        test('should normalize Microsoft user with all fields', () => {
            const userData = {
                id: 'ms123',
                displayName: 'John Doe',
                givenName: 'John',
                surname: 'Doe',
                mail: 'john@example.com'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'ms123',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: null,
                provider: 'microsoft'
            });
        });

        test('should use userPrincipalName as email fallback', () => {
            const userData = {
                id: 'ms456',
                givenName: 'Jane',
                surname: 'Smith',
                userPrincipalName: 'jane@company.onmicrosoft.com'
            };

            const result = normalizer.normalize(userData);

            expect(result.email).toBe('jane@company.onmicrosoft.com');
            expect(result.name).toBe('Jane Smith');
        });
    });

    describe('TrelloUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const TrelloNormalizer = require('../../../src/config/providers/trello/oauth-userinfo-normalizer').TrelloUserInfoNormalizer;
            normalizer = new TrelloNormalizer();
        });

        test('should normalize Trello user with full name', () => {
            const userData = {
                id: 'trello123',
                username: 'johndoe',
                fullName: 'John Doe',
                email: 'john@example.com',
                avatarUrl: 'https://trello-avatars.s3.amazonaws.com/avatar.png'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'trello123',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://trello-avatars.s3.amazonaws.com/avatar.png',
                provider: 'trello'
            });
        });

        test('should use username when fullName is missing', () => {
            const userData = {
                id: 'trello456',
                username: 'janesmith',
                email: 'jane@example.com'
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('janesmith');
            expect(result.firstName).toBe('janesmith');
            expect(result.lastName).toBe('');
        });
    });

    describe('TodoistUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const TodoistNormalizer = require('../../../src/config/providers/todoist/oauth-userinfo-normalizer').TodoistUserInfoNormalizer;
            normalizer = new TodoistNormalizer();
        });

        test('should normalize Todoist user with full data', () => {
            const userData = {
                user: {
                    id: 'todoist123',
                    email: 'john@example.com',
                    full_name: 'John Doe',
                    avatar_big: 'https://d2zxe8z6u3p2u2.cloudfront.net/avatar_big.jpg',
                    avatar_medium: 'https://d2zxe8z6u3p2u2.cloudfront.net/avatar_medium.jpg'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'todoist123',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://d2zxe8z6u3p2u2.cloudfront.net/avatar_big.jpg',
                provider: 'todoist'
            });
        });

        test('should use avatar_medium as fallback', () => {
            const userData = {
                user: {
                    id: 'todoist456',
                    email: 'user@example.com',
                    full_name: 'Jane Smith',
                    avatar_medium: 'https://d2zxe8z6u3p2u2.cloudfront.net/avatar_medium.jpg'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result.avatar).toBe('https://d2zxe8z6u3p2u2.cloudfront.net/avatar_medium.jpg');
        });
    });

    describe('DropboxUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const DropboxNormalizer = require('../../../src/config/providers/dropbox/oauth-userinfo-normalizer').DropboxUserInfoNormalizer;
            normalizer = new DropboxNormalizer();
        });

        test('should normalize Dropbox user with full name', () => {
            const userData = {
                account_id: 'dbid:AAH4f99T0taONIb-OurWxbNQ6ywGRopQngc',
                email: 'john@example.com',
                name: {
                    display_name: 'John Doe',
                    given_name: 'John',
                    surname: 'Doe'
                },
                profile_photo_url: 'https://dl-web.dropbox.com/account_photo.jpg'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'dbid:AAH4f99T0taONIb-OurWxbNQ6ywGRopQngc',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://dl-web.dropbox.com/account_photo.jpg',
                provider: 'dropbox'
            });
        });

        test('should construct name from given_name and surname when display_name is missing', () => {
            const userData = {
                account_id: 'dbid:AAH-test',
                name: {
                    given_name: 'Jane',
                    surname: 'Smith'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('Jane Smith');
            expect(result.firstName).toBe('Jane');
            expect(result.lastName).toBe('Smith');
        });
    });

    describe('RiotUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const RiotNormalizer = require('../../../src/config/providers/riot/oauth-userinfo-normalizer').RiotUserInfoNormalizer;
            normalizer = new RiotNormalizer();
        });

        test('should normalize Riot user with game name and tag', () => {
            const userData = {
                puuid: 'riot-puuid-123',
                email: 'player@example.com',
                acct: {
                    game_name: 'RiotPlayer',
                    tag_line: 'NA1'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'riot-puuid-123',
                email: 'player@example.com',
                name: 'RiotPlayer#NA1',
                firstName: 'RiotPlayer',
                lastName: 'NA1',
                avatar: null,
                provider: 'riot'
            });
        });

        test('should use preferred_username as fallback', () => {
            const userData = {
                sub: 'riot-sub-456',
                email: 'user@example.com',
                preferred_username: 'RiotGamer'
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('RiotGamer');
            expect(result.firstName).toBe('');
            expect(result.lastName).toBe('');
        });
    });

    describe('RobloxUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const RobloxNormalizer = require('../../../src/config/providers/roblox/oauth-userinfo-normalizer').RobloxUserInfoNormalizer;
            normalizer = new RobloxNormalizer();
        });

        test('should normalize Roblox user with full name', () => {
            const userData = {
                sub: 'roblox123',
                email: 'player@example.com',
                name: 'John Doe',
                nickname: 'johndoe',
                preferred_username: 'john',
                picture: 'https://tr.rbxcdn.com/avatar.png'
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: 'roblox123',
                email: 'player@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://tr.rbxcdn.com/avatar.png',
                provider: 'roblox'
            });
        });

        test('should use nickname as fallback', () => {
            const userData = {
                sub: 'roblox456',
                email: 'user@example.com',
                nickname: 'RobloxPlayer'
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('RobloxPlayer');
            expect(result.firstName).toBe('RobloxPlayer');
            expect(result.lastName).toBe('');
        });
    });

    describe('ItchioUserInfoNormalizer', () => {
        let normalizer: any;

        beforeEach(() => {
            const ItchioNormalizer = require('../../../src/config/providers/itchio/oauth-userinfo-normalizer').ItchioUserInfoNormalizer;
            normalizer = new ItchioNormalizer();
        });

        test('should normalize Itch.io user with display name', () => {
            const userData = {
                user: {
                    id: 12345,
                    username: 'johndoe',
                    display_name: 'John Doe',
                    email: 'john@example.com',
                    cover_url: 'https://img.itch.zone/cover.png'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result).toEqual({
                id: '12345',
                email: 'john@example.com',
                name: 'John Doe',
                firstName: 'John',
                lastName: 'Doe',
                avatar: 'https://img.itch.zone/cover.png',
                provider: 'itchio'
            });
        });

        test('should use username when display_name is missing', () => {
            const userData = {
                user: {
                    id: 54321,
                    username: 'gamedev',
                    email: 'dev@example.com'
                }
            };

            const result = normalizer.normalize(userData);

            expect(result.name).toBe('gamedev');
            expect(result.firstName).toBe('gamedev');
            expect(result.lastName).toBe('');
        });
    });

    describe('BattlenetUserInfoNormalizer', () => {
        test('should normalize Battle.net user with battletag', () => {
            const normalizeUserInfo = require('../../../src/config/providers/battlenet/oauth-userinfo-normalizer').normalizeUserInfo;

            const userData = {
                sub: 'battlenet123',
                battletag: 'Player#1234',
                email: 'player@example.com'
            };

            const result = normalizeUserInfo(userData);

            expect(result).toEqual({
                id: 'battlenet123',
                name: 'Player#1234',
                email: 'player@example.com'
            });
        });

        test('should use battletag as id fallback', () => {
            const normalizeUserInfo = require('../../../src/config/providers/battlenet/oauth-userinfo-normalizer').normalizeUserInfo;

            const userData = {
                battletag: 'Gamer#5678',
                email: 'gamer@example.com'
            };

            const result = normalizeUserInfo(userData);

            expect(result.id).toBe('Gamer#5678');
            expect(result.name).toBe('Gamer#5678');
        });
    });
});
