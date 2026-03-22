INSERT INTO "Service" ("id", "name", "displayName", "description", "iconUrl", "websiteUrl", "isWebhook", "webhookUrl", "webhookSecret", "providerId", "updatedAt") VALUES
('discord', 'discord', 'Discord', 'Send messages to Discord channels and users', NULL, 'https://discord.com', false, '/webhooks/discord', NULL, 'discord', NOW()),
('github', 'github', 'GitHub', 'Automate your GitHub workflows', NULL, 'https://github.com', false, NULL, NULL, 'github', NOW()),
('gitlab', 'gitlab', 'GitLab', 'Automate your GitLab workflows', NULL, 'https://gitlab.com', false, NULL, NULL, 'gitlab', NOW()),
('google_calendar', 'google_calendar', 'Google Calendar', 'Automate your Google Calendar event workflows', NULL, 'https://calendar.google.com', false, '/webhooks/calendar', NULL, 'google', NOW()),
('google_drive', 'google_drive', 'Google Drive', 'Automate your Google Drive storage', NULL, 'https://drive.google.com', false, NULL, NULL, 'google', NOW()),
('google_gmail', 'google_gmail', 'Gmail', 'Automate your Gmail inbox', NULL, 'https://gmail.com', false, NULL, NULL, 'google', NOW()),
('google_youtube', 'google_youtube', 'YouTube', 'Automate your YouTube video and channel workflows', NULL, 'https://www.youtube.com', false, '/webhooks/youtube', NULL, 'google', NOW()),
('microsoft_onedrive', 'microsoft_onedrive', 'OneDrive', 'Microsoft OneDrive cloud storage', NULL, 'https://www.microsoft.com/fr-fr/microsoft-365/outlook/email-and-calendar-software-microsoft-outlook', false, NULL, NULL, 'microsoft', NOW()),
('microsoft_outlook', 'microsoft_outlook', 'Outlook', 'Microsoft Outlook email and calendar', NULL, 'https://www.microsoft.com/fr-fr/microsoft-365/onedrive/online-cloud-storage', false, NULL, NULL, 'microsoft', NOW()),
('notion', 'notion', 'Notion', 'Automate your Notion workspace workflows', NULL, 'https://www.notion.so', false, NULL, NULL, 'notion', NOW()),
('reddit', 'reddit', 'Reddit', 'Automate your Reddit experience', NULL, 'https://reddit.com', false, NULL, NULL, 'reddit', NOW()),
('spotify', 'spotify', 'Spotify', 'Automate your Spotify music and playlist workflows', NULL, 'https://www.spotify.com', false, NULL, NULL, 'spotify', NOW()),
('todoist', 'todoist', 'Todoist', 'Automate your task management', NULL, 'https://todoist.com', false, NULL, NULL, 'todoist', NOW()),
('twitch', 'twitch', 'Twitch', 'Automate your Twitch streaming workflows', NULL, 'https://www.twitch.tv', false, '/webhooks/twitch', NULL, 'twitch', NOW())
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "displayName" = EXCLUDED."displayName", "description" = EXCLUDED."description", "iconUrl" = EXCLUDED."iconUrl", "websiteUrl" = EXCLUDED."websiteUrl", "isWebhook" = EXCLUDED."isWebhook", "webhookUrl" = EXCLUDED."webhookUrl", "webhookSecret" = EXCLUDED."webhookSecret", "providerId" = EXCLUDED."providerId", "updatedAt" = NOW();