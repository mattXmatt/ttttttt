
import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class StreamGoesLiveTrigger {
    private static isLive: Map<string, boolean> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { userId } = configuration;
        const accessToken = freshConnection?.accessToken;
        const clientId = process.env.TWITCH_CLIENT_ID;
        if (!accessToken) {
            throw new Error("Twitch OAuth connection required");
        }

        if (!clientId) {
            throw new Error("Twitch client ID not configured");
        }

        try {
            const isNumericId = /^\d+$/.test(String(userId));
            const queryParam = isNumericId ? 'user_id' : 'user_login';

            const response = await fetch(
                `https://api.twitch.tv/helix/streams?${queryParam}=${userId}`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch stream: ${response.status} - ${error}`);
            }

            const data: any = await response.json();
            const isCurrentlyLive = data.data && data.data.length > 0;
            const uniqueKey = configuration.uniqueKey || userId;
            const wasLive = StreamGoesLiveTrigger.isLive.get(uniqueKey) || false;


            StreamGoesLiveTrigger.isLive.set(uniqueKey, isCurrentlyLive);

            if (isCurrentlyLive && !wasLive) {
                const stream = data.data[0];
                return {
                    triggered: true,
                    data: {
                        streamId: stream.id,
                        userName: stream.user_name,
                        title: stream.title,
                        gameName: stream.game_name,
                        viewerCount: stream.viewer_count,
                        startedAt: stream.started_at
                    }
                };
            }
            return { triggered: false };
        } catch (error) {
            console.error("Twitch stream goes live trigger error:", error);
            throw error;
        }
    }
}

export default new StreamGoesLiveTrigger();
