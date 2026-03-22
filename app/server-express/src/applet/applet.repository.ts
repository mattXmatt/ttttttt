import {Prisma, Service, Provider} from '@prisma/client';
import {CreateAppletDto, AppletDto, AppletStepDto, UpdateAppletDto} from './applet.interface';
import {ServiceDto} from "../service/service.interface";
import { prisma } from '../config/prisma';

type ServiceWithProvider = Service & { provider: Provider };

type AppletWithSteps = Prisma.AppletGetPayload<{
    include: {
        appletSteps: { include: { event: true } },
        requiredServices: {
            include: {
                provider: true
            }
        }
    }
}>

export class AppletRepository {

    private _mapAppletToDto(applet: AppletWithSteps): AppletDto {
        const steps: AppletStepDto[] = applet.appletSteps.map(step => ({
            id: step.id,
            appletId: step.appletId,
            eventId: step.eventId,
            connectionId: step.connectionId ?? undefined,
            serviceId: step.event?.serviceId ?? '',
            type: step.type.toLowerCase() as 'trigger' | 'action',
            execIndex: step.execIndex,
            configuration: step.configuration ? JSON.parse(JSON.stringify(step.configuration)) : null,
            conditions: step.conditions ? JSON.parse(JSON.stringify(step.conditions)) : null,
            schedule: step.schedule ?? undefined,
            delayMinutes: step.delayMinutes ?? 0,
            createdAt: step.createdAt,
            updatedAt: step.updatedAt
        }));

        const requiredServices: ServiceDto[] = applet.requiredServices.map((service: ServiceWithProvider) => ({
            id: service.id,
            name: service.name,
            displayName: service.displayName,
            description: service.description,
            iconUrl: service.iconUrl,
            websiteUrl: service.websiteUrl,
            isWebhook: service.isWebhook,
            providerId: service.providerId,
            requiresOAuth: service.provider.requiresOAuth,
            oauthProvider: service.provider.oauthProvider,
            isActive: true,
            createdAt: service.createdAt
        }));

        return {
            id: applet.id,
            name: applet.name,
            displayName: applet.displayName,
            userId: applet.userId,
            description: applet.description,
            author: applet.author,
            tags: applet.tags,
            isPublic: applet.isPublic,
            isActive: applet.isActive,
            requiredServices: requiredServices,
            parameters: applet.parameters as Record<string, any> | null ?? null,
            steps: steps,
            createdAt: applet.createdAt,
            updatedAt: applet.updatedAt
        };
    }

    async createApplet(data: CreateAppletDto): Promise<AppletDto> {
        const newApplet = await prisma.applet.create({
            data: {
                name: data.name,
                displayName: data.displayName ?? data.name,
                userId: data.userId,
                description: data.description,
                author: data.author ?? "user",
                tags: data.tags,
                isPublic: data.isPublic,
                isActive: data.isActive,
                requiredServices: {
                    connect: data.requiredServices?.map((id: string) => ({ id }))
                },
                parameters: (data.parameters as Prisma.InputJsonObject) ?? Prisma.JsonNull,
                appletSteps: {
                    create: data.steps.map(step => ({
                        event: {
                            connect: { id: step.eventId }
                        },
                        ...(step.connectionId && {
                            connection: {
                                connect: { id: step.connectionId }
                            }
                        }),
                        serviceId: step.serviceId,
                        type: step.type.toUpperCase() as 'TRIGGER' | 'ACTION',
                        execIndex: step.execIndex,
                        configuration: (step.configuration as Prisma.InputJsonObject) ?? Prisma.JsonNull,
                        conditions: (step.conditions as any as Prisma.InputJsonObject) ?? Prisma.JsonNull,
                        schedule: step.schedule,
                        delayMinutes: step.delayMinutes
                    }))
                }
            },
            include: {
                appletSteps: {
                    include: { event: true }
                },
                requiredServices: {
                    include: {
                        provider: true
                    }
                }
            }
        });

        return this._mapAppletToDto(newApplet);
    }

    async getAllApplets(): Promise<AppletDto[] | null> {
      const applets: AppletWithSteps[] = await prisma.applet.findMany({
        where: {
            isPublic: true,
        },
        include: {
            appletSteps: { include: { event: true } },
            requiredServices: {
            include: {
                provider: true
            }
        }
        }
      });

      return applets.map(this._mapAppletToDto);
    }

    async getAppletById(id: string): Promise<AppletDto | null> {
        const applet = await prisma.applet.findUnique({
          where: { id },
          include: {
              appletSteps: { include: { event: true } },
              requiredServices: {
            include: {
                provider: true
            }
        }
          }
        });

        if (!applet) {
            return null;
        }

        return this._mapAppletToDto(applet);
    }

    async getAppletByUserId(userId: string): Promise<AppletDto[]> {
        const applet: AppletWithSteps[] = await prisma.applet.findMany({
            where: { userId },
            include: {
                appletSteps: { include: { event: true } },
                requiredServices: {
            include: {
                provider: true
            }
        }
            }
        });

        return applet.map(this._mapAppletToDto);
    }

    async getAppletsByService(serviceId: string): Promise<AppletDto[]> {
        const applets: AppletWithSteps[] = await prisma.applet.findMany({
            where: {
                appletSteps: {
                    some: {
                        event: {
                            serviceId: serviceId,
                        },
                    },
                },
            },
            include: {
                appletSteps: {
                    include: {
                        event: true,
                    },
                },
                requiredServices: {
            include: {
                provider: true
            }
        }
            },
        });

        return applets.map(this._mapAppletToDto);
    }

    async deleteApplet(id: string): Promise<AppletDto> {
            const deletedApplet = await prisma.applet.delete({
                where: {id},
                include: {
                    appletSteps: { include: { event: true } },
                    requiredServices: {
            include: {
                provider: true
            }
        }
                }
            });

            return this._mapAppletToDto(deletedApplet);
    }

    async updateApplet(id: string, data: UpdateAppletDto): Promise<AppletDto> {
            const appletSelected: Prisma.AppletUpdateInput = {
                name: data.name,
                displayName: data.displayName,
                description: data.description ?? undefined,
                author: data.author ?? undefined,
                tags: data.tags,
                isPublic: data.isPublic,
                isActive: data.isActive,
                requiredServices: {
                    set: data.requiredServices?.map((id: string) => ({ id }))
                },
                parameters: data.parameters === null ? Prisma.JsonNull : data.parameters as Prisma.InputJsonObject
            }

            const updatedApplet = await prisma.applet.update(
                {
                    data: appletSelected,
                    where: {id},
                    include: {
                        appletSteps: {include: {event: true}},
                        requiredServices: {
            include: {
                provider: true
            }
        }
                    }
                }
            )
            return this._mapAppletToDto(updatedApplet);
    }
}