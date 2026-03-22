import 'package:flutter/material.dart';

class ServiceDisplayInfo {
  final String iconPath;
  final int color;
  final String displayName;

  ServiceDisplayInfo({
    required this.iconPath,
    required this.color,
    required this.displayName,
  });
}

int _parseColor(String hexColor) {
  hexColor = hexColor.toUpperCase().replaceAll("#", "");
  if (hexColor.length == 6) {
    hexColor = "FF$hexColor";
  }
  return int.parse(hexColor, radix: 16);
}

final ServiceDisplayInfo _defaultServiceInfo = ServiceDisplayInfo(
  displayName: 'Service',
  iconPath: 'lib/images/white_icon/area-logo.png',
  color: 0xFF6A1B9A,
);

final Map<String, ServiceDisplayInfo> _serviceDisplayMap = {
  'spotify': ServiceDisplayInfo(
    displayName: "Spotify",
    color: _parseColor("#1DB954"),
    iconPath: "lib/images/white_icon/Spotify_Primary_Logo_RGB_White.png",
  ),
  'google_gmail': ServiceDisplayInfo(
    displayName: "Gmail",
    color: _parseColor("#FF0000"),
    iconPath: "lib/images/white_icon/gmail-white-icon.png",
  ),
  'discord': ServiceDisplayInfo(
    displayName: "Discord",
    color: _parseColor("#0052B0"),
    iconPath: "lib/images/white_icon/Discord-Icon-White.png",
  ),
  'github': ServiceDisplayInfo(
    displayName: "Github",
    color: _parseColor("#000000"),
    iconPath: "lib/images/white_icon/github-mark-white.png",
  ),
  'twitch': ServiceDisplayInfo(
    displayName: "Twitch",
    color: _parseColor("#9147FF"),
    iconPath: "lib/images/white_icon/twitch-white.png",
  ),
  'google_calendar': ServiceDisplayInfo(
    displayName: "Calendar",
    color: _parseColor("#4285F4"),
    iconPath: "lib/images/white_icon/calendar-white-icon.png",
  ),
  'notion': ServiceDisplayInfo(
    displayName: "Notion",
    color: _parseColor("#333333"),
    iconPath: "lib/images/white_icon/notion-white-icon.png",
  ),
  'slack': ServiceDisplayInfo(
    displayName: "Slack",
    color: _parseColor("#4A154B"),
    iconPath: "lib/images/white_icon/slack-notion-white.png",
  ),
  'trello': ServiceDisplayInfo(
    displayName: "Trello",
    color: _parseColor("#0079BF"),
    iconPath: "lib/images/white_icon/trello-white-icon.png",
  ),
  'reddit': ServiceDisplayInfo(
    displayName: "Reddit",
    color: _parseColor("#FF4500"),
    iconPath: "lib/images/white_icon/reddit-white-icon.png",
  ),
  'todoist': ServiceDisplayInfo(
    displayName: "Todoist",
    color: _parseColor("#FF4500"),
    iconPath: "lib/images/white_icon/todoist-white-icon.png",
  ),
  'gitlab': ServiceDisplayInfo(
    displayName: "Gitlab",
    color: _parseColor("#FC6D26"),
    iconPath: "lib/images/white_icon/gitlab-white-icon.png",
  ),
  'dropbox': ServiceDisplayInfo(
    displayName: "Dropbox",
    color: _parseColor("#0061FE"),
    iconPath: "lib/images/white_icon/dropbox-white-icon.png",
  ),
  'microsoft_outlook': ServiceDisplayInfo(
    displayName: "Outlook",
    color: _parseColor("#0072C6"),
    iconPath: "lib/images/white_icon/outlook-white-icon.png",
  ),
  'microsoft_onedrive': ServiceDisplayInfo(
    displayName: "Onedrive",
    color: _parseColor("#0078D4"),
    iconPath: "lib/images/white_icon/onedrive-white-icon.png",
  ),
  'linear': ServiceDisplayInfo(
    displayName: "Linear",
    color: _parseColor("#5E6AD2"),
    iconPath: "lib/images/white_icon/linear-white-icon.png",
  ),
  'epic_games': ServiceDisplayInfo(
    displayName: "Epic Games",
    color: _parseColor("#000000"),
    iconPath: "lib/images/white_icon/epic_games-white-icon.png",
  ),
  'google_drive': ServiceDisplayInfo(
    displayName: "Drive",
    color: _parseColor("#FBBC04"),
    iconPath: "lib/images/white_icon/drive-white-icon.png",
  ),
  'google_youtube': ServiceDisplayInfo(
    displayName: "Youtube",
    color: _parseColor("#FF0000"),
    iconPath: "lib/images/white_icon/youtube-white-icon.png",
  ),
  'gog': ServiceDisplayInfo(
    displayName: "Gog",
    color: _parseColor("#5100DC"),
    iconPath: "lib/images/white_icon/gog-white-icon.png",
  ),
  'riot_league_of_legends': ServiceDisplayInfo(
    displayName: "League of Legends",
    color: _parseColor("#C79B3B"),
    iconPath: "lib/images/white_icon/league_of_legends-white-icon.png",
  ),
  'roblox': ServiceDisplayInfo(
    displayName: "Roblox",
    color: _parseColor("#3661FF"),
    iconPath: "lib/images/white_icon/roblox-white-icon.png",
  ),
  'withings': ServiceDisplayInfo(
    displayName: "Withings",
    color: _parseColor("#7DB0CF"),
    iconPath: "lib/images/white_icon/withings-white-icon.png",
  ),
  'battlenet_world_of_warcraft': ServiceDisplayInfo(
    displayName: "World of Warcraft",
    color: _parseColor("#0787AC"),
    iconPath: "lib/images/white_icon/world_of_warcraft.png",
  ),
  'figma': ServiceDisplayInfo(
    displayName: "Figma",
    color: _parseColor("#000000"),
    iconPath: "lib/images/white_icon/figma-white-icon.png",
  ),
  'itchio': ServiceDisplayInfo(
    displayName: "Itchio",
    color: _parseColor("#fa5c5c"),
    iconPath: "lib/images/white_icon/itchio-white-icon.png",
  ),
  'strava': ServiceDisplayInfo(
    displayName: "Strava",
    color: _parseColor("#FC4C02"),
    iconPath: "lib/images/white_icon/strava-white-icon.png",
  ),

  'whatsapp': ServiceDisplayInfo(
    displayName: "WhatsApp",
    color: _parseColor("#25D366"),
    iconPath: "lib/images/white_icon/Digital_Glyph_White.png",
  ),
  'google': ServiceDisplayInfo( 
    displayName: "Google",
    color: _parseColor("#4285F4"),
    iconPath: "lib/images/white_icon/google-white-icon.png",
  ),
  'instagram': ServiceDisplayInfo(
    displayName: "Instagram",
    color: _parseColor("#E1306C"),
    iconPath: "lib/images/white_icon/Instagram_Glyph_White.png",
  ),
  'unity': ServiceDisplayInfo(
    displayName: "Unity",
    color: _parseColor("#3d3d3d"),
    iconPath: "lib/images/white_icon/U_Cube_1C_White.png",
  ),
};

ServiceDisplayInfo getServiceDisplayInfo(String serviceName) {
  return _serviceDisplayMap[serviceName] ?? _defaultServiceInfo;
}