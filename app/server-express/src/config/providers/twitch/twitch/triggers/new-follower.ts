
import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewFollowerTrigger {
    private lastCheckedId: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection?.accessToken;
        const clientId = process.env.TWITCH_CLIENT_ID;

        if (!accessToken) {
            throw new Error("Twitch OAuth connection required");
        }

        if (!clientId) {
            throw new Error("Twitch client ID not configured");
        }

        try {
            // Get broadcaster ID first
            const userResponse = await fetch(
                `https://api.twitch.tv/helix/users`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId
                    }
                }
            );

            if (!userResponse.ok) {
                return { triggered: false };
            }

            const userData: any = await userResponse.json();
            const broadcasterId = userData.data[0]?.id;

            if (!broadcasterId) {
                return { triggered: false };
            }

            const response = await fetch(
                `https://api.twitch.tv/helix/channels/followers?broadcaster_id=${broadcasterId}&first=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Client-Id": clientId
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch followers: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.data || data.data.length === 0) {
                return { triggered: false };
            }

            const latestFollower = data.data[0];
            const followerId = latestFollower.user_id;

            if (this.lastCheckedId === followerId) {
                return { triggered: false };
            }

            const previousId = this.lastCheckedId;
            this.lastCheckedId = followerId;

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    followerId,
                    followerName: latestFollower.user_name,
                    followedAt: latestFollower.followed_at
                }
            };
        } catch (error) {
            console.error("Twitch new follower trigger error:", error);
            throw error;
        }
    }
}

export default new NewFollowerTrigger();
