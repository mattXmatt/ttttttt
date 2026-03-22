import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewVideoInChannelTrigger {
    private lastCheckedVideoId: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { channelId } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("YouTube OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&order=date&type=video&maxResults=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch videos: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.items || data.items.length === 0) {
                return { triggered: false };
            }

            const latestVideo = data.items[0];
            const videoId = latestVideo.id.videoId;
            const cacheKey = `${channelId}`;

            const lastVideoId = this.lastCheckedVideoId.get(cacheKey);

            if (lastVideoId === videoId) {
                return { triggered: false };
            }

            this.lastCheckedVideoId.set(cacheKey, videoId);

            if (!lastVideoId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    videoId,
                    title: latestVideo.snippet.title,
                    description: latestVideo.snippet.description,
                    channelTitle: latestVideo.snippet.channelTitle,
                    publishedAt: latestVideo.snippet.publishedAt,
                    videoUrl: `https://www.youtube.com/watch?v=${videoId}`
                }
            };
        } catch (error) {
            console.error("YouTube new video trigger error:", error);
            throw error;
        }
    }
}

export default new NewVideoInChannelTrigger();
