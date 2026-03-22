    import { PrismaClient, Prisma } from "@prisma/client"
    import {ServiceResponse, UpdateServiceDto, CreateServiceDto, ServiceDto} from "./service.interface";

    const prisma = new PrismaClient();

    export class ServiceRepository {

        async createService(data: CreateServiceDto): Promise<ServiceResponse> {
            const service = await prisma.service.findFirst({where: {name: data.name}});
            if (service) {
                return {
                    success: false,
                    message: `${data.name} service already exists`
                }
            }
            const newService = await prisma.service.create({
                data: {
                    name: data.name,
                    displayName: data.displayName,
                    description: data.description ?? '',
                    iconUrl: data.iconUrl ?? null,
                    websiteUrl: data.websiteUrl ?? '',
                    isWebhook: data.isWebhook ?? false,
                    webhookUrl: data.webhookUrl ?? null,
                    webhookSecret: data.webhookSecret ?? null,
                    providerId: data.providerId,
                }
            });
            const serviceCreated: ServiceDto = {
                id: newService.id,
                name: newService.name,
                displayName: newService.displayName,
                description: newService.description,
                iconUrl: newService.iconUrl,
                websiteUrl: newService.websiteUrl,
                isWebhook: newService.isWebhook,
                webhookUrl: newService.webhookUrl,
                webhookSecret: newService.webhookSecret,
                providerId: newService.providerId,
                createdAt: newService.createdAt,
            };
            return {
                success: true,
                result: serviceCreated
            }
        }

        async getAllServices(): Promise<ServiceResponse> {
            const services = await prisma.service.findMany({
                include: {
                    provider: true 
                }
            });

            if (services.length === 0) {
                return {
                    success: true,
                    message: 'No services found',
                    result: []
                }
            }
            const servicesFound: ServiceDto[] = services.map(service => ({
                id: service.id,
                name: service.name,
                displayName: service.displayName,
                description: service.description,
                iconUrl: service.iconUrl,
                websiteUrl: service.websiteUrl,
                isWebhook: service.isWebhook,
                webhookUrl: service.webhookUrl,
                webhookSecret: service.webhookSecret,
                providerId: service.providerId,
                createdAt: service.createdAt,
                oauthProvider: service.provider?.oauthProvider ?? null,
            }));
            return {
                success: true,
                result: servicesFound
            }
        }

        async getServiceByName(name: string): Promise<ServiceResponse> {
            const service = await prisma.service.findUnique({ where: {name} });
            if (!service) {
                return {
                    success: false,
                    message: 'Service not found'
                };
            }
            const serviceSelected: ServiceDto = {
                id: service.id,
                name: service.name,
                displayName: service.displayName,
                description: service.description,
                iconUrl: service.iconUrl,
                websiteUrl: service.websiteUrl,
                isWebhook: service.isWebhook,
                webhookUrl: service.webhookUrl,
                webhookSecret: service.webhookSecret,
                providerId: service.providerId,
                createdAt: service.createdAt,
            };
            return {
                success: true,
                result: serviceSelected
            }
        }

        async getServiceById(id: string): Promise<ServiceResponse> {
            const service = await prisma.service.findUnique({ where: {id} });
            if (!service) {
                return {
                    success: false,
                    message: 'Service not found'
                };
            }
            const serviceSelected: ServiceDto = {
                id: service.id,
                name: service.name,
                displayName: service.displayName,
                description: service.description,
                iconUrl: service.iconUrl,
                websiteUrl: service.websiteUrl,
                isWebhook: service.isWebhook,
                webhookUrl: service.webhookUrl,
                webhookSecret: service.webhookSecret,
                providerId: service.providerId,
                createdAt: service.createdAt,
            };
            return {
                success: true,
                result: serviceSelected
            }
        }

        async updateService(id: string, data: UpdateServiceDto): Promise<ServiceResponse> {
            const service = await prisma.service.findFirst({ where: { id } });
            if (!service) {
                return {
                    success: false,
                    message: 'Service not found'
                };
            }
            const updatedService = await prisma.service.update({
                where: { id },
                data: {
                    name: data.name ?? service.name,
                    displayName: data.displayName ?? service.displayName,
                    description: data.description ?? service.description,
                    iconUrl: data.iconUrl ?? service.iconUrl,
                    websiteUrl: data.websiteUrl ?? service.websiteUrl,
                    isWebhook: data.isWebhook ?? service.isWebhook,
                    webhookUrl: data.webhookUrl ?? service.webhookUrl,
                    webhookSecret: data.webhookSecret ?? service.webhookSecret,
                    providerId: data.providerId ?? service.providerId,
                }
            });
            const serviceUpdated: ServiceDto = {
                id: updatedService.id,
                name: updatedService.name,
                displayName: updatedService.displayName,
                description: updatedService.description,
                iconUrl: updatedService.iconUrl,
                websiteUrl: updatedService.websiteUrl,
                isWebhook: updatedService.isWebhook,
                webhookUrl: updatedService.webhookUrl,
                webhookSecret: updatedService.webhookSecret,
                providerId: updatedService.providerId,
                createdAt: updatedService.createdAt,
            };
            return {
                success: true,
                result: serviceUpdated,
            }
        }

        async deleteService(id: string): Promise<ServiceResponse> {
            const service = await prisma.service.findUnique({where: {id}});
            if (!service) {
                return {
                    success: false,
                    message: 'Service not found'
                }
            }
            const deletedService = await prisma.service.delete({where: {id}});
            const serviceDeleted: ServiceDto = {
                id: deletedService.id,
                name: deletedService.name,
                displayName: deletedService.displayName,
                description: deletedService.description,
                iconUrl: deletedService.iconUrl,
                websiteUrl: deletedService.websiteUrl,
                isWebhook: deletedService.isWebhook,
                webhookUrl: deletedService.webhookUrl,
                webhookSecret: deletedService.webhookSecret,
                providerId: deletedService.providerId,
                createdAt: deletedService.createdAt,
            };
            return {
                success: true,
                result: serviceDeleted
            }
        }
    }