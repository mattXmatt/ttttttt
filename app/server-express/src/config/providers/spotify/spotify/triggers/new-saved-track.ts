import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";

export class NewSavedTrackTrigger {
    private lastCheckedId: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection?.accessToken;

        if (!accessToken) {
            throw new Error("Spotify OAuth connection required");
        }

        try {
            const response = await fetch(
                `https://api.spotify.com/v1/me/tracks?limit=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch saved tracks: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.items || data.items.length === 0) {
                return { triggered: false };
            }

            const latestTrack = data.items[0].track;
            const trackId = latestTrack.id;

            if (this.lastCheckedId === trackId) {
                return { triggered: false };
            }

            const previousId = this.lastCheckedId;
            this.lastCheckedId = trackId;

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    trackId,
                    trackName: latestTrack.name,
                    artistName: latestTrack.artists[0]?.name || "Sleep Token",
                    albumName: latestTrack.album.name,
                    trackUrl: latestTrack.external_urls.spotify
                }
            };
        } catch (error) {
            console.error("Spotify new saved track trigger error:", error);
            throw error;
        }
    }
}

export default new NewSavedTrackTrigger();
