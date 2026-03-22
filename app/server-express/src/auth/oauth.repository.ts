import { Prisma, PrismaClient, OAuthConnection } from '@prisma/client';
import {CreateOAuthConnectionDto, OAuthConnectionDto, UpdateOAuthConnectionDto} from "./interfaces/auth.interfaces";

const prisma = new PrismaClient();

export class OauthConnectionRepository {

    private _mapToDto(connection: OAuthConnection): OAuthConnectionDto {
        return {
            id: connection.id,
            userId: connection.userId,
            providerId: connection.providerId,
            accessToken: connection.accessToken,
            refreshToken: connection.refreshToken,
            expiresAt: connection.expiresAt,
            scope: connection.scope,
            providerUserId: connection.providerUserId,
            providerUsername: connection.providerUsername,
            providerEmail: connection.providerEmail,
            providerAvatarUrl: connection.providerAvatarUrl,
            createdAt: connection.createdAt,
            updatedAt: connection.updatedAt
        };
    }

    async createOauthConnection(data: CreateOAuthConnectionDto): Promise<OAuthConnectionDto> {
        const newOauthConnection = await prisma.oAuthConnection.create({
            data: {
                user: { connect: { id: data.userId } },
                provider: { connect: { id: data.providerId } },
                accessToken: data.accessToken,
                refreshToken: data.refreshToken,
                expiresAt: data.expiresAt,
                scope: data.scope,
                providerUserId: data.providerUserId,
                providerUsername: data.providerUsername,
                providerEmail: data.providerEmail,
                providerAvatarUrl: data.providerAvatarUrl,
            }
        });

        return this._mapToDto(newOauthConnection)
    }

    async getOauthConnectionById(id: string): Promise<OAuthConnectionDto | null> {
        const connection = await prisma.oAuthConnection.findUnique({
            where: { id }
        });

        if (!connection) {
            return null;
        }

        return this._mapToDto(connection);
    }

    async getOauthConnectionByProvider(userId: string, providerId: string): Promise<OAuthConnectionDto | null> {

        const connection = await prisma.oAuthConnection.findUnique({
            where: {
                userId_providerId: { userId, providerId }
            }
        });

        if (!connection) {
            return null;
        }

        return this._mapToDto(connection);
    }

    async getOauthConnectionsByUserId(userId: string): Promise<OAuthConnectionDto[]> {
        const connections = await prisma.oAuthConnection.findMany({
            where: { userId }
        });

        return connections.map(this._mapToDto);
    }

    async updateOauthConnection(id: string, data: UpdateOAuthConnectionDto): Promise<OAuthConnectionDto> {
        const { userId, providerId, ...restOfData } = data;

        const updateData: Prisma.OAuthConnectionUpdateInput = { ...restOfData };
        if (providerId) {
            updateData.provider = { connect: { id: providerId } };
        }

        const updatedConnection = await prisma.oAuthConnection.update({
            where: { id },
            data: updateData
        });

        return this._mapToDto(updatedConnection);
    }

    async deleteOauthConnection(id: string): Promise<OAuthConnectionDto> {
        const deletedConnection = await prisma.oAuthConnection.delete({
            where: { id }
        });

        return this._mapToDto(deletedConnection);
    }
}
