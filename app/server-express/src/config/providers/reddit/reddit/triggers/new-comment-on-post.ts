import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewCommentOnPostTrigger {
    private static lastCheckedId: Map<string, string> = new Map();

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const { subreddit } = configuration;
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Reddit OAuth connection required");
        }

        if (!subreddit) {
            throw new Error("Subreddit parameter is required");
        }

        try {
            const response = await fetch(
                `https://oauth.reddit.com/r/${subreddit}/comments?limit=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "User-Agent": "AREA-PROJECT-TEK3/2.0.1 (by team 15)"
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch comments: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.data?.children || data.data.children.length === 0) {
                return { triggered: false };
            }

            const latestComment = data.data.children[0].data;
            const commentId = latestComment.id;

            if (NewCommentOnPostTrigger.lastCheckedId.get(subreddit) === commentId) {
                return { triggered: false };
            }

            const previousId = NewCommentOnPostTrigger.lastCheckedId.get(subreddit);
            NewCommentOnPostTrigger.lastCheckedId.set(subreddit, commentId);

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    commentId,
                    postId: latestComment.link_id?.replace('t3_', '') || "",
                    body: latestComment.body,
                    author: latestComment.author,
                    url: `https://reddit.com${latestComment.permalink}`
                }
            };
        } catch (error) {
            console.error("Reddit new comment trigger error:", error);
            throw error;
        }
    }
}

export default new NewCommentOnPostTrigger();
