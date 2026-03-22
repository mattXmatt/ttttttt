import { OAuthTokenRefreshHelper } from "../../../../../auth/services/oauth-token-refresh.helper";


export class NewPlaylistCreatedTrigger {
    private lastCheckedId: string | null = null;

    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        if (!connection) {
            throw new Error("No OAuth connection provided");
        }
        if (!connection) {
            throw new Error("No OAuth connection provided");
        }

        const freshConnection = await OAuthTokenRefreshHelper.ensureFreshConnection(connection);
        const accessToken = freshConnection.accessToken;
    

        try {
            const response = await fetch(
                `https://api.spotify.com/v1/me/playlists?limit=1`,
                {
                    headers: {
                        "Authorization": `Bearer ${accessToken}`
                    }
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to fetch playlists: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            if (!data.items || data.items.length === 0) {
                return { triggered: false };
            }

            const latestPlaylist = data.items[0];
            const playlistId = latestPlaylist.id;

            if (this.lastCheckedId === playlistId) {
                return { triggered: false };
            }

            const previousId = this.lastCheckedId;
            this.lastCheckedId = playlistId;

            if (!previousId) {
                return { triggered: false };
            }

            return {
                triggered: true,
                data: {
                    playlistId,
                    playlistName: latestPlaylist.name,
                    playlistUrl: latestPlaylist.external_urls.spotify,
                    trackCount: latestPlaylist.tracks.total
                }
            };
        } catch (error) {
            console.error("Spotify new playlist trigger error:", error);
            throw error;
        }
    }
}

export default new NewPlaylistCreatedTrigger();
