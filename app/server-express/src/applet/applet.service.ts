import {AppletRepository} from "./applet.repository";
import {AppletDto, CreateAppletDto, ResponseApplet, UpdateAppletDto} from "./applet.interface";
import { Prisma } from "@prisma/client";

export class AppletService {

    private appletRepository: AppletRepository;

    constructor() {
        this.appletRepository = new AppletRepository();
    }

    async createApplet(data: CreateAppletDto, userId: string): Promise<ResponseApplet> {
        try {
            // Use userId from parameter to ensure proper ownership
            const newApplet: AppletDto = await this.appletRepository.createApplet({
                ...data,
                userId
            });
            return {success: true, result: newApplet};
        } catch (error: any) {
            console.error("Error on create applet service: ", error);
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                return { success: false, message: "An applet with this name already exists." };
            }
            return {success: false, message: "Failed to create applet"};
        }
    }

    async updateApplet(id: string, data: UpdateAppletDto, userId: string): Promise<ResponseApplet> {
        try {
            const appletToUpdate: AppletDto | null = await this.appletRepository.getAppletById(id);
            if (!appletToUpdate) {
                return { success: false, message: "Applet not found." };
            }
            if (appletToUpdate.userId !== userId /* && is not Admin ? */) {
                return { success: false, message: "Forbidden: wrong rights to update this applet" };
            }
            const updatedApplet: AppletDto = await this.appletRepository.updateApplet(id, data);
            return {success: true, result: updatedApplet};
        } catch (error: any) {
            console.error("Error on update applet service: ", error);
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                return { success: false, message: "An applet with this name already exists." };
            }
            return {success: false, message: "Failed to update applet"};
        }
    }

    async deleteApplet(id: string, userId: string): Promise<ResponseApplet> {
        try {
            const existingApplet: AppletDto | null = await this.appletRepository.getAppletById(id);
            if (!existingApplet) {
                return { success: false, message: "Applet not found." };
            }
            if (existingApplet.userId !== userId) {
                return { success: false, message: "Forbidden: wrong rights to delete the applet" };
            }
            const deletedApplet = await this.appletRepository.deleteApplet(id);
            return {success: true, result: deletedApplet};
        } catch (error: any) {
            console.error("Error on delete applet service: ", error);
            return {success: false, message: "Failed to delete applet"};
        }
    }

    async getAppletById(id: string): Promise<ResponseApplet> {
        try {
            const applet: AppletDto | null = await this.appletRepository.getAppletById(id);
            if (!applet) {
                return { success: false, message: "Applet not found." };
            }
            return {success: true, result: applet};
        } catch (error: any) {
            console.error("Error on get applet from id service: ", error);
            return {success: false, message: "Failed to get applet"};
        }
    }

    async getAllApplets(): Promise<ResponseApplet> {
        try {
            const applets: AppletDto[] | null = await this.appletRepository.getAllApplets();
            if (applets === null) {
                console.log("No applets found");
                return { success: true, result: [] };
            }
            return {success: true, result: applets};
        } catch (error: any) {
            console.error("Error on get all applets service: ", error);
            return {success: false, message: "Failed to get all applet service"};
        }
    }

    async getAppletsByUserId(userId: string): Promise<ResponseApplet> {
        try {
            const applets: AppletDto[] | null = await this.appletRepository.getAppletByUserId(userId);
            if (applets === null) {
                return { success: true, result: [] };
            }
            return {success: true, result: applets};
        } catch (error: any) {
            console.error("Error on get applets by user id service: ", error);
            return {success: false, message: "Failed to get applets by user id service"};
        }
    }

    async getAppletsByService(serviceId: string): Promise<ResponseApplet> {
        try {
            const applets: AppletDto[] | null = await this.appletRepository.getAppletsByService(serviceId);
            if (applets === null) {
                return { success: true, result: [] };
            }
            return {success: true, result: applets};
        } catch (error: any) {
            console.error("Error on get applets by service id service: ", error);
            return {success: false, message: "Failed to get applets by service id service"};
        }
    }
}