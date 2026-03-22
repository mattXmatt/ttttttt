import "dotenv/config";

// OAuth providers list
const OAUTH_PROVIDERS = [
  "GITHUB",
  "GOOGLE",
  "DISCORD",
  "SPOTIFY",
  "TWITCH",
  "NOTION",
  "SLACK",
  "TRELLO",
  "REDDIT",
  "TODOIST",
  "DROPBOX",
  "LINEAR",
  "GITLAB",
  "MICROSOFT",
  "BATTLENET",
  "RIOT",
  "ITCHIO",
  "ROBLOX",
  "FIGMA",
  "STRAVA",
  "WITHINGS",
] as const;

// Helper to load OAuth credentials for a provider
function loadOAuthCredentials(provider: string) {
  return {
    [`${provider}_CLIENT_ID`]: process.env[`${provider}_CLIENT_ID`] || "",
    [`${provider}_CLIENT_SECRET`]: process.env[`${provider}_CLIENT_SECRET`] || "",
  };
}

// Build OAuth credentials object
const oauthCredentials = OAUTH_PROVIDERS.reduce((acc, provider) => {
  return { ...acc, ...loadOAuthCredentials(provider) };
}, {});

export const env = {
  APP_URL: process.env.APP_URL || "http://localhost:8080",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:8081",

  PROJECT_ROOT: process.env.PROJECT_ROOT || "",
  CONFIG_DIR: process.env.CONFIG_DIR || "",

  ...oauthCredentials,

  // Special API keys for specific providers
  RIOT_API_KEY: process.env.RIOT_API_KEY || "",

  // Email configuration
  EMAIL_HOST: process.env.EMAIL_HOST || "smtp.gmail.com",
  EMAIL_PORT: parseInt(process.env.EMAIL_PORT || "587", 10),
  EMAIL_SECURE: process.env.EMAIL_SECURE === "true",
  EMAIL_USER: process.env.EMAIL_USER || "",
  EMAIL_PASSWORD: process.env.EMAIL_PASSWORD || "",
  EMAIL_FROM: process.env.EMAIL_FROM || "noreply@area.com",

  // security (for bcrypt) set to 12 for prod, 8 for dev
  BCRYPT_ROUNDS: parseInt(process.env.BCRYPT_ROUNDS || "8", 8),

  JWT_SECRET: process.env.JWT_SECRET || "default_secret",
};

// Required environment variables validation
if (!env.PROJECT_ROOT) {
  throw new Error("Error: PROJECT_ROOT is not set");
}
if (!env.CONFIG_DIR) {
  throw new Error("Error: CONFIG_DIR is not set");
}
if (!env.JWT_SECRET) {
    throw new Error("Error: JWT_SECRET is not set");
}


console.log("Using PROJECT_ROOT:", env.PROJECT_ROOT);
console.log("Using CONFIG_DIR:", env.CONFIG_DIR);

// Warn about missing OAuth provider credentials
OAUTH_PROVIDERS.forEach((provider) => {
  const clientIdKey = `${provider}_CLIENT_ID` as keyof typeof env;
  if (!env[clientIdKey]) {
    console.warn(`Warning: ${clientIdKey} is not set`);
  }
});