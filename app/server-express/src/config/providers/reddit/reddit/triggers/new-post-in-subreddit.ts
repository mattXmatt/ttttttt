import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewPostInSubredditTrigger {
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
                `https://oauth.reddit.com/r/${subreddit}/new?limit=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "User-Agent": "AREA-PROJECT-TEK3/2.0.1 (by team 15)"
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch posts: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.data?.children || data.data.children.length === 0) {
                return { triggered: false };
            }

            const latestPost = data.data.children[0].data;
            const postId = latestPost.id;
            const cacheKey = `${subreddit}:${postId}`;

            if (NewPostInSubredditTrigger.lastCheckedId.get(subreddit) === postId) {
                return { triggered: false };
            }

            const previousId = NewPostInSubredditTrigger.lastCheckedId.get(subreddit);
            NewPostInSubredditTrigger.lastCheckedId.set(subreddit, postId);

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    postId,
                    title: latestPost.title,
                    author: latestPost.author,
                    url: `https://reddit.com${latestPost.permalink}`,
                    selftext: latestPost.selftext || ""
                }
            };
        } catch (error) {
            console.error("Reddit new post in subreddit trigger error:", error);
            throw error;
        }
    }
}

export default new NewPostInSubredditTrigger();
