import { OAuthServiceConnectionService } from "./oauth-connection.service";
import { prisma } from "../../config/prisma";

export class OAuthTokenRefreshHelper {
  static async ensureFreshConnection(connection: any): Promise<any> {
    if (!connection || !connection.id) {
      throw new Error("Invalid connection object");
    }

    const now = new Date();
    const expiresAt = connection.expiresAt ? new Date(connection.expiresAt) : null;

    if (expiresAt && expiresAt.getTime() - now.getTime() < 5 * 60 * 1000) {
      console.log(`Token expired/expiring soon, refreshing... (connectionId: ${connection.id})`);
      
      try {
        const refreshedConnection = await OAuthServiceConnectionService.refreshConnection(connection.id);
        console.log(`Token refreshed successfully for connection ${connection.id}`);
        return refreshedConnection;
      } catch (error) {
        console.error("Failed to refresh token:", error);
        throw new Error("Token refresh failed. Please reconnect the service.");
      }
    }

    return connection;
  }
}
