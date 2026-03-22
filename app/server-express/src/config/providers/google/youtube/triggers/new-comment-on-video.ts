import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewCommentOnVideoTrigger {
    private lastCheckedCommentId: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { videoId } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("YouTube OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&order=time&maxResults=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch comments: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.items || data.items.length === 0) {
                return { triggered: false };
            }

            const latestComment = data.items[0].snippet.topLevelComment;
            const commentId = latestComment.id;
            const cacheKey = `${videoId}`;

            const lastCommentId = this.lastCheckedCommentId.get(cacheKey);

            if (lastCommentId === commentId) {
                return { triggered: false };
            }

            this.lastCheckedCommentId.set(cacheKey, commentId);

            if (!lastCommentId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    commentId,
                    authorName: latestComment.snippet.authorDisplayName,
                    textDisplay: latestComment.snippet.textDisplay,
                    likeCount: latestComment.snippet.likeCount,
                    publishedAt: latestComment.snippet.publishedAt
                }
            };
        } catch (error) {
            console.error("YouTube new comment trigger error:", error);
            throw error;
        }
    }
}

export default new NewCommentOnVideoTrigger();
