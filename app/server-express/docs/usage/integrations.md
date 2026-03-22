# Integrations

21 providers with 26 services for 143 events total

## Providers & Services

### Battle.net:
#### [World of Warcraft](https://develop.battle.net/documentation):
**Triggers**:
- character_level_changed
- new_achievement_unlocked
**Actions**:
- get_achievement_details
- get_character_equipment
- get_character_profile
- get_guild_info

### Discord:
#### [Discord](https://discord.com/developers/docs/reference):
**Triggers**:
- new_message_in_channel
- user_joins_server
**Actions**:
- add_role
- create_channel
- kick_member
- send_dm
- send_message
- send_webhook

### Dropbox:
#### [Dropbox](https://www.dropbox.com/developers/documentation/http/overview):
**Triggers**:
- file_modified
- new_file_added
**Actions**:
- create_folder
- move_file
- share_file
- upload_file

### Figma:
#### [Figma](https://www.figma.com/developers/api):
**Triggers**:
- new_comment_on_file
**Actions**:
- add_comment
- get_file_info

### GitHub:
#### [GitHub](https://docs.github.com/en/rest?apiVersion=2022-11-28):
**Triggers**:
- new_push
- on_assignation
**Actions**:
- create_comment
- create_issue
- pull
- star_repository

### GitLab:
#### [GitLab](https://docs.gitlab.com/ee/api/rest/):
**Triggers**:
- merge_request_opened
- new_commit_pushed
**Actions**:
- add_comment
- create_branch
- create_issue
- create_merge_request

### Google:
#### [Calendar](https://developers.google.com/workspace/calendar/api/guides/overview):
**Triggers**:
- event_starting_soon
- new_event_created
**Actions**:
- add_attendee
- create_event
- delete_event
- update_event

#### [Drive](https://developers.google.com/drive/api/guides/about-sdk):
**Triggers**:
- file_shared_with_me
- new_file_added
**Actions**:
- create_folder
- move_file
- share_file
- upload_file

#### [Gmail](https://developers.google.com/gmail/api/guides):
**Triggers**:
- email_starred
- new_email_received
**Actions**:
- archive_email
- mark_as_read
- send_email
- star_email

#### [YouTube](https://developers.google.com/youtube/v3/docs):
**Triggers**:
- new_comment_on_video
- new_video_in_channel
**Actions**:
- add_to_playlist
- comment_on_video
- like_video
- subscribe_to_channel

### itch.io:
#### [itch.io](https://itch.io/docs/api/serverside):
**Triggers**:
- new_game_uploaded
- new_purchase
**Actions**:
- get_game_stats
- get_sales_data
- get_user_profile
- list_my_games

### Linear:
#### [Linear](https://developers.linear.app/docs/graphql/working-with-the-graphql-api):
**Triggers**:
- issue_status_changed
- new_issue_created
**Actions**:
- add_comment
- assign_issue
- create_issue
- update_issue

### Microsoft:
#### [OneDrive](https://learn.microsoft.com/en-us/onedrive/developer/):
**Triggers**:
- file_shared
- new_file_uploaded
**Actions**:
- create_folder
- move_file
- share_file
- upload_file

#### [Outlook](https://learn.microsoft.com/en-us/graph/api/overview):
**Triggers**:
- calendar_event_created
- new_email_received
**Actions**:
- create_calendar_event
- mark_as_read
- move_email
- send_email

### Notion:
#### [Notion](https://developers.notion.com/):
**Triggers**:
- new_page_created
- page_updated
**Actions**:
- add_to_database
- create_comment
- create_page
- update_page

### Reddit:
#### [Reddit](https://www.reddit.com/dev/api/):
**Triggers**:
- new_comment_on_post
- new_post_in_subreddit
**Actions**:
- add_comment
- create_post
- save_post
- upvote_post

### Riot Games:
#### [League of Legends](https://developer.riotgames.com/):
**Triggers**:
- match_completed
- rank_changed
**Actions**:
- get_champion_mastery
- get_match_history
- get_ranked_stats
- get_summoner_profile

### Roblox:
#### [Roblox](https://create.roblox.com/docs/cloud/reference/oauth2):
**Triggers**:
- friend_request_received
- new_badge_earned
**Actions**:
- get_badges
- get_friends_list
- get_inventory_count
- get_user_info

### Slack:
#### [Slack](https://api.slack.com/web):
**Triggers**:
- new_message_posted
- user_joined_channel
**Actions**:
- add_reaction
- create_channel
- pin_message
- send_message

### Spotify:
#### [Spotify](https://developer.spotify.com/documentation/web-api):
**Triggers**:
- new_playlist_created
- new_saved_track
**Actions**:
- add_to_queue
- create_playlist
- play_track
- save_track

### Strava:
#### [Strava](https://developers.strava.com/):
**Triggers**:
- new_activity
**Actions**:
- get_activity_details
- get_athlete_stats

### Todoist:
#### [Todoist](https://developer.todoist.com/rest/v2/):
**Triggers**:
- new_task_created
- task_completed
**Actions**:
- add_comment
- complete_task
- create_task
- update_task

### Trello:
#### [Trello](https://developer.atlassian.com/cloud/trello/rest/):
**Triggers**:
- card_moved
- new_card_created
**Actions**:
- add_comment
- add_label
- create_card
- move_card

### Twitch:
#### [Twitch](https://dev.twitch.tv/docs/api/reference):
**Triggers**:
- new_follower
- stream_goes_live
**Actions**:
- create_clip
- create_marker
- send_chat_message
- update_stream_title

### Withings:
#### [Withings](https://developer.withings.com/):
**Triggers**:
- new_measurement
**Actions**:
- get_activity_summary
- get_body_measurements

---

## Prebuilt Applets

AREA provides 12 ready-to-use prebuilt applet templates focused on gaming and game development automation.

### Gaming & Streaming

1. **Twitch stream live notification to Discord**
   - Automatically notify your Discord server when you go live on Twitch
   - `twitch_live_to_discord`

2. **New YouTube gaming video to Discord**
   - Post Discord notification when you upload a new gaming video to YouTube
   - `youtube_gaming_video_to_discord`

3. **YouTube gaming stream to Discord**
   - Announce YouTube gaming livestreams and premieres to Discord
   - `youtube_to_discord_gaming_stream`

4. **Reddit gaming posts to Discord**
   - Share trending posts from gaming subreddits to Discord
   - `reddit_gaming_posts_to_discord`

5. **Reddit indie game discoveries to Discord**
   - Share indie game discoveries from Reddit to your Discord community
   - `reddit_indiegaming_to_discord`

6. **itch.io game upload to Discord announcement**
   - Automatically announce new game uploads from itch.io to Discord
   - `itchio_new_game_to_discord`

### Game Development

7. **GitHub game release to Discord**
   - Announce new game releases from GitHub to Discord
   - `github_game_release_to_discord`

8. **GitHub game bug reports to Discord**
   - Forward game bug reports and issues from GitHub to Discord
   - `github_game_issue_to_discord`

9. **GitHub game development commits to Discord**
   - Track game development progress by posting commits to Discord
   - `github_gamedev_push_to_discord`

10. **GitHub game project milestones to Discord**
    - Celebrate game development milestones and achievements on Discord
    - `github_game_project_milestone`

11. **Reddit game dev discussions to Discord**
    - Share game development discussions and tutorials from Reddit to Discord
    - `reddit_gamedev_posts_to_discord`

### Development (Legacy)

12. **Discord DM notification on GitHub push**
    - Receive Discord DM when someone pushes to your repository
    - `github_push_to_discord_dm`

### Using Prebuilt Applets

Prebuilt applets can be instantiated through the API by providing:
- The prebuilt applet ID
- Required configuration values (e.g., channel IDs, repository names)
- OAuth connection IDs for the required services

Each prebuilt applet includes example configurations and usage scenarios to help you get started quickly.
