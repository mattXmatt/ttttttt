import { PrismaClient, Prisma } from "@prisma/client";
import { ProviderDto, CreateProviderDto, UpdateProviderDto, ResponseProvider } from "./provider.interface";

const prisma = new PrismaClient();

export class ProviderRepository {

async createProvider(data: CreateProviderDto): Promise<ResponseProvider> {
    const existing = await prisma.provider.findFirst({ where: { name: data.name } });
    if (existing) {
        return {
            success: false,
            message: `${data.name} provider already exists`,
        };
    }

    const prismaData = {
        name: data.name,
        displayName: data.displayName,
        description: data.description ?? '',
        iconUrl: data.iconUrl ?? null,
        websiteUrl: data.websiteUrl ?? '',
        requiresOAuth: data.requiresOAuth,
        oauthProvider: data.oauthProvider ?? null,
        authorizationUrl: data.authorizationUrl ?? null,
        tokenUrl: data.tokenUrl ?? null,
        userInfoUrl: data.userInfoUrl ?? null,
        defaultScope: data.defaultScope ? { set: data.defaultScope } : undefined,
        oauthParams: data.oauthParams ?? undefined,
        isActive: data.isActive ?? true,
    };

    const newProvider = await prisma.provider.create({ data: prismaData });

    const providerCreated: ProviderDto = {
        id: newProvider.id,
        name: newProvider.name,
        displayName: newProvider.displayName,
        description: newProvider.description,
        iconUrl: newProvider.iconUrl,
        websiteUrl: newProvider.websiteUrl,
        requiresOAuth: newProvider.requiresOAuth,
        oauthProvider: newProvider.oauthProvider,
        authorizationUrl: newProvider.authorizationUrl,
        tokenUrl: newProvider.tokenUrl,
        userInfoUrl: newProvider.userInfoUrl,
        defaultScope: newProvider.defaultScope ?? [],
        oauthParams: typeof newProvider.oauthParams === 'object' ? newProvider.oauthParams as Record<string,string> : {},
        isActive: newProvider.isActive,
        createdAt: newProvider.createdAt,
        updatedAt: newProvider.updatedAt,
    };

    return {
        success: true,
        result: providerCreated,
    };
}


    async getAllProviders(): Promise<ResponseProvider> {
        const providers = await prisma.provider.findMany();

        if (!providers.length) {
            return { success: true, message: "No providers found", result: [] };
        }

        const providersFound: ProviderDto[] = providers.map(p => ({
            id: p.id,
            name: p.name,
            displayName: p.displayName,
            description: p.description ?? '',
            iconUrl: p.iconUrl ?? null,
            websiteUrl: p.websiteUrl ?? null,
            requiresOAuth: p.requiresOAuth,
            oauthProvider: p.oauthProvider ?? null,
            authorizationUrl: p.authorizationUrl ?? null,
            tokenUrl: p.tokenUrl ?? null,
            userInfoUrl: p.userInfoUrl ?? null,
            defaultScope: p.defaultScope ?? [],
            oauthParams: typeof p.oauthParams === 'object' ? p.oauthParams as Record<string,string> : {},
            isActive: p.isActive,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
        }));

        return { success: true, result: providersFound };
    }

    async getProviderByName(name: string): Promise<ResponseProvider> {
        const provider = await prisma.provider.findUnique({ where: { name } });

        if (!provider) {
            return { success: false, message: "Provider not found" };
        }

        const providerSelected: ProviderDto = {
            id: provider.id,
            name: provider.name,
            displayName: provider.displayName,
            description: provider.description ?? '',
            iconUrl: provider.iconUrl ?? null,
            websiteUrl: provider.websiteUrl ?? null,
            requiresOAuth: provider.requiresOAuth,
            oauthProvider: provider.oauthProvider ?? null,
            authorizationUrl: provider.authorizationUrl ?? null,
            tokenUrl: provider.tokenUrl ?? null,
            userInfoUrl: provider.userInfoUrl ?? null,
            defaultScope: provider.defaultScope ?? [],
            oauthParams: typeof provider.oauthParams === 'object' ? provider.oauthParams as Record<string,string> : {},
            isActive: provider.isActive,
            createdAt: provider.createdAt,
            updatedAt: provider.updatedAt,
        };

        return { success: true, result: providerSelected };
    }

    async getProviderById(id: string): Promise<ResponseProvider> {
        const provider = await prisma.provider.findUnique({ where: { id } });

        if (!provider) {
            return { success: false, message: "Provider not found" };
        }

        const providerSelected: ProviderDto = {
            id: provider.id,
            name: provider.name,
            displayName: provider.displayName,
            description: provider.description ?? '',
            iconUrl: provider.iconUrl ?? null,
            websiteUrl: provider.websiteUrl ?? null,
            requiresOAuth: provider.requiresOAuth,
            oauthProvider: provider.oauthProvider ?? null,
            authorizationUrl: provider.authorizationUrl ?? null,
            tokenUrl: provider.tokenUrl ?? null,
            userInfoUrl: provider.userInfoUrl ?? null,
            defaultScope: provider.defaultScope ?? [],
            oauthParams: typeof provider.oauthParams === 'object' ? provider.oauthParams as Record<string,string> : {},
            isActive: provider.isActive,
            createdAt: provider.createdAt,
            updatedAt: provider.updatedAt,
        };

        return { success: true, result: providerSelected };
    }

    async updateProvider(id: string, data: UpdateProviderDto): Promise<ResponseProvider> {
        const provider = await prisma.provider.findUnique({ where: { id } });

        if (!provider) {
            return { success: false, message: "Provider not found" };
        }

        const updated = await prisma.provider.update({
            where: { id },
            data: {
                ...data,
                description: data.description ?? '',
                websiteUrl: data.websiteUrl ?? '',
                defaultScope: data.defaultScope ? { set: data.defaultScope } : undefined,
                oauthParams: data.oauthParams ?? undefined,
            },
        });

        const providerUpdated: ProviderDto = {
            id: updated.id,
            name: updated.name,
            displayName: updated.displayName,
            description: updated.description ?? '',
            iconUrl: updated.iconUrl ?? null,
            websiteUrl: updated.websiteUrl ?? null,
            requiresOAuth: updated.requiresOAuth,
            oauthProvider: updated.oauthProvider ?? null,
            authorizationUrl: updated.authorizationUrl ?? null,
            tokenUrl: updated.tokenUrl ?? null,
            userInfoUrl: updated.userInfoUrl ?? null,
            defaultScope: updated.defaultScope ?? [],
            oauthParams: typeof updated.oauthParams === 'object' ? updated.oauthParams as Record<string,string> : {},
            isActive: updated.isActive,
            createdAt: updated.createdAt,
            updatedAt: updated.updatedAt,
        };

        return { success: true, result: providerUpdated };
    }

    async deleteProvider(id: string): Promise<ResponseProvider> {
        const provider = await prisma.provider.findUnique({ where: { id } });

        if (!provider) {
            return { success: false, message: "Provider not found" };
        }

        const deleted = await prisma.provider.delete({ where: { id } });

        const providerDeleted: ProviderDto = {
            id: deleted.id,
            name: deleted.name,
            displayName: deleted.displayName,
            description: deleted.description ?? '',
            iconUrl: deleted.iconUrl ?? null,
            websiteUrl: deleted.websiteUrl ?? null,
            requiresOAuth: deleted.requiresOAuth,
            oauthProvider: deleted.oauthProvider ?? null,
            authorizationUrl: deleted.authorizationUrl ?? null,
            tokenUrl: deleted.tokenUrl ?? null,
            userInfoUrl: deleted.userInfoUrl ?? null,
            defaultScope: deleted.defaultScope ?? [],
            oauthParams: typeof deleted.oauthParams === 'object' ? deleted.oauthParams as Record<string,string> : {},
            isActive: deleted.isActive,
            createdAt: deleted.createdAt,
            updatedAt: deleted.updatedAt,
        };

        return { success: true, result: providerDeleted };
    }
}
