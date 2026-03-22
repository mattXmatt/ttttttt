import { Request, Response } from "express";
import { ConfigLoaderService } from "../config/config-loader.service";
import { OAuthServiceConnectionService } from "../auth/services/oauth-connection.service";
import { getAuthUser } from "../middleware/auth-helper";
import { AppletService, CreateAppletFromPrebuiltRequest, CreateAppletRequest } from "./area-applet.service";
import { prisma } from "../config/prisma"

// Service Discorvery API calls (je sais que c endpoints le nom, mais g juste envie de faire rager Matthias... hehe)
export class AreaController {
    getProviders = async (_req: Request, res: Response) => {
        await ConfigLoaderService.initialize();
        const providers = ConfigLoaderService.getAllProviders();
        res.json({ providers });
    };

    getServices = async (_req: Request, res: Response) => {
        await ConfigLoaderService.initialize();
        const services = ConfigLoaderService.getAllServices();
        res.json({ services });
    };

    getServicesByProvider = async (req: Request, res: Response) => {
        await ConfigLoaderService.initialize();
        const services = await ConfigLoaderService.getServicesByProvider(req.params.providerId);
        res.json({ services });
    };

    getTriggers = async (req: Request, res: Response) => {
        await ConfigLoaderService.initialize();
        const triggers = ConfigLoaderService.getTriggersByService(req.params.serviceId);
        res.json({ triggers });
    };

    getActions = async (req: Request, res: Response) => {
        await ConfigLoaderService.initialize();
        const actions = ConfigLoaderService.getActionsByService(req.params.serviceId);
        res.json({ actions });
    };

    // Service Connection Endpoints

    connectService = async (req: Request, res: Response) => {
        const { serviceId, redirectUrl, sessionToken } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            const authUrl = await OAuthServiceConnectionService.generateServiceAuthUrl(
                user.id,
                serviceId,
                redirectUrl
            );
            res.json({ success: true, authUrl });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to initiate service connection" });
        }
    };

    serviceCallback = async (req: Request, res: Response) => {
        const { provider } = req.params;
        const { code, state, service, error, sessionToken } = req.query as any;
        try {
            if (error) {
                throw new Error(`OAuth authorization denied: ${error}`);
            }

            if (!code || !state || !service) {
                throw new Error("Missing required OAuth parameters");
            }

            const user = await getAuthUser(sessionToken);
            const result = await OAuthServiceConnectionService.handleServiceCallback(
                user.id,
                provider,
                service,
                code,
                state
            );

            if (!result.success) {
                throw new Error(result.message || "Service connection failed");
            }

            res.json(result);
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "OAuth callback failed" });
        }
    };

    getUserConnections = async (req: Request, res: Response) => {
        const { sessionToken } = req.query as any;
        try {
            const user = await getAuthUser(sessionToken);
            const connections = await OAuthServiceConnectionService.getUserConnections(user.id);
            res.json({ connections });
        } catch (error) {
            res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch connections" });
        }
    };

    disconnectService = async (req: Request, res: Response) => {
        const { connectionId } = req.params;
        const { sessionToken } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            await OAuthServiceConnectionService.disconnectService(user.id, connectionId);
            res.json({ success: true, message: "Service disconnected successfully" });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to disconnect service" });
        }
    };

    getUserConnectionMappings = async (req: Request, res: Response) => {
        const { sessionToken } = req.query as any;
        try {
            const user = await getAuthUser(sessionToken);
            const connections = await OAuthServiceConnectionService.getUserConnections(user.id);
            const mappings: Record<string, string> = {};

            for (const connection of connections) {
                if (connection.serviceId) {
                    const service = await prisma.service.findUnique({ where: { id: connection.serviceId } });
                    if (service) {
                        const serviceKey = service.name.toLowerCase();
                        mappings[serviceKey] = connection.id;
                    }
                }
            }
            res.json({ mappings });
        } catch (error) {
            res.status(500).json({ message: error instanceof Error ? error.message : "Failed to fetch connection mappings" });
        }
    };

    getRequiredConnectionsForApplet = async (req: Request, res: Response) => {
        const { appletId } = req.params;
        const { sessionToken } = req.query as any;
        try {
            const user = await getAuthUser(sessionToken);
            await ConfigLoaderService.initialize();

            const prebuiltConfigResponse = await ConfigLoaderService.getPrebuiltApplet(appletId);
            if (!prebuiltConfigResponse || !prebuiltConfigResponse.success || !prebuiltConfigResponse.result)
                return res.status(404).json({ message: "Prebuilt applet not found" });

            const prebuiltConfig = prebuiltConfigResponse.result as any;

            const requiredServices = new Set<string>();
            for (const step of prebuiltConfig.steps) {
                requiredServices.add(step.serviceId);
            }

            const requirements = [];
            for (const serviceId of requiredServices) {
                const serviceConfigResponse = await ConfigLoaderService.getService(serviceId);
                if (!serviceConfigResponse || !serviceConfigResponse.success || !serviceConfigResponse.result)
                    continue;

                const serviceConfig = serviceConfigResponse.result as any;

                const dbService = await prisma.service.findUnique({
                    where: { name: serviceConfig.name },
                });
                if (!dbService)
                    continue;

                let connection = null;
                if (serviceConfig.requiresOAuth) {
                    connection = await prisma.oAuthConnection.findFirst({
                        where: {
                            userId: user.id,
                            serviceId: dbService.id
                        },
                    });
                }
                requirements.push({
                    serviceId: serviceConfig.id,
                    serviceName: serviceConfig.name,
                    serviceDisplayName: serviceConfig.displayName,
                    requiresOAuth: serviceConfig.requiresOAuth,
                    isConnected: serviceConfig.requiresOAuth ? !!connection : true,
                    connectionId: connection?.id,
                });
            }

            const autoMappings: Record<string, string> = {};
            for (const req of requirements) {
                if (req.connectionId) {
                    autoMappings[req.serviceId.toLowerCase()] = req.connectionId;
                }
            }
            res.json({
                requirements,
                autoMappings,
                allConnected: requirements.every(r => r.isConnected)
            });
        } catch (error) {
            res.status(500).json({ message: error instanceof Error ? error.message : "Failed to check required connections" });
        }
    };

    //Prebuilt Applets Endpoints

    getPrebuiltApplets = async (_req: Request, res: Response) => {
        await ConfigLoaderService.initialize();
        const applets = await ConfigLoaderService.getPublicPrebuiltApplets();
        res.json({ applets });
    };

    getPrebuiltAppletsByCategory = async (req: Request, res: Response) => {
        const { category } = req.params;
        await ConfigLoaderService.initialize();
        const applets = await ConfigLoaderService.getPrebuiltAppletsByCategory(category);
        res.json({ applets });
    };

    getPrebuiltApplet = async (req: Request, res: Response) => {
        const { appletId } = req.params;
        await ConfigLoaderService.initialize();
        const applet = await ConfigLoaderService.getPrebuiltApplet(appletId);
        if (!applet)
            return res.status(404).json({ message: "Prebuilt applet not found" });
        res.json({ applet });
    };

    // User Applets Endpoints

    createApplet = async (req: Request, res: Response) => {
        const { request, sessionToken }: { request: Omit<CreateAppletRequest, "userId">, sessionToken: string } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            const applet = await AppletService.createApplet({ ...request, userId: user.id });
            res.json({ success: true, applet });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to create applet" });
        }
    };

    createAppletFromPrebuilt = async (req: Request, res: Response) => {
        const { request, sessionToken }: { request: Omit<CreateAppletFromPrebuiltRequest, "userId">, sessionToken: string } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            const applet = await AppletService.createFromPrebuilt({ ...request, userId: user.id });
            res.json({ success: true, applet });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to create applet from prebuilt" });
        }
    };

    getUserApplets = async (req: Request, res: Response) => {
        const { sessionToken } = req.query as any;
        const user = await getAuthUser(sessionToken);
        const applets = await AppletService.getUserApplets(user.id);
        res.json({ applets });
    };

    toggleApplet = async (req: Request, res: Response) => {
        const { appletId } = req.params;
        const { isActive, sessionToken } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            const applet = await AppletService.toggleApplet(appletId, user.id, isActive);
            res.json({ success: true, applet });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to toggle applet" });
        }
    };

    toggleAppletPublic = async (req: Request, res: Response) => {
        const { appletId } = req.params;
        const { isPublic, sessionToken } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            const applet = await AppletService.togglePublic(appletId, user.id, isPublic);
            res.json({ success: true, applet });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to toggle applet visibility" });
        }
    };

    deleteApplet = async (req: Request, res: Response) => {
        const { appletId } = req.params;
        const { sessionToken } = req.body;
        try {
            const user = await getAuthUser(sessionToken);
            await AppletService.deleteApplet(appletId, user.id);
            res.json({ success: true, message: "Applet deleted successfully" });
        } catch (error) {
            res.status(400).json({ message: error instanceof Error ? error.message : "Failed to delete applet" });
        }
    };
}