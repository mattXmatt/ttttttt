import {AppletService} from "./applet.service";
import {AppletDto, CreateAppletDto, ResponseApplet, UpdateAppletDto} from "./applet.interface";
import {Request, Response} from "express";

const appletService = new AppletService();

class AppletController {

    static async createApplet(req: Request<{}, {}, CreateAppletDto>, res: Response) {
        try {
            const data: CreateAppletDto = req.body;
            const userId: string = res.locals.user.id;
            const applet: ResponseApplet = await appletService.createApplet(data, userId);

            if (applet.success) {
                return res.status(201).json(applet);
            }
            if (applet.message?.includes("already exists")) {
                return res.status(409).json(applet);
            }
            return  res.status(400).json(applet);
        } catch (error: any) {
            console.log("Error on create applet controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async updateApplet(req: Request<{ id: string }, {}, UpdateAppletDto>, res: Response) {
        try {
            const { id } = req.params;
            const data: UpdateAppletDto = req.body;
            const userId: string = res.locals.user.id;
            const response: ResponseApplet = await appletService.updateApplet(id, data, userId);

            console.log("update");
            if (!response.success) {
                if (response.message?.startsWith("Forbidden")) {
                    return res.status(403).json(response)
                }
                if (response.message === "Applet not found") {
                    return res.status(404).json(response)
                }
                if (response.message?.includes("already exists")) {
                    return res.status(409).json(response);
                }
                return res.status(500).json(response)
            }
            return res.status(200).json(response)
        } catch (error) {
            console.log("Error on update applet controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getAppletById(req: Request<{ id: string }>, res: Response) {
        try {
            const { id } = req.params;
            const response: ResponseApplet = await appletService.getAppletById(id);

            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error) {
            console.log("Error on get applet by id controller", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getApplets(req: Request, res: Response) {
       try {
            const response: ResponseApplet = await appletService.getAllApplets();
            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error) {
            console.log("Error on get applets controller", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async deleteApplet(req: Request<{ id: string }>, res: Response) {
        try {
            const userId: string = res.locals.user.id;
            const {id} = req.params;

            const response: ResponseApplet = await appletService.deleteApplet(id, userId);
            if (!response.success) {
                if (response.message?.startsWith("Forbidden")) {
                    return res.status(403).json(response)
                }
                if (response.message === "Applet not found") {
                    return res.status(404).json(response)
                }
                return res.status(500).json(response)
            }
            return res.status(200).json(response)
        } catch (error) {
            console.log("Error on delete Applet controller", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getAppletsByUserId(req: Request, res: Response) {
        try {
            const userId: string = res.locals.user.id;
            const response: ResponseApplet = await appletService.getAppletsByUserId(userId);

            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error) {
            console.log("Error on get applets by user id controller", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getAppletsByService(req: Request, res: Response) {
        try {
            const serviceId: string = req.params.serviceId;
            const response: ResponseApplet = await appletService.getAppletsByService(serviceId);

            if (!response.success) {
                return res.status(400).json(response);
            }
            res.status(200).json(response);
        } catch (error) {
            console.log("Error on get applets by service id controller", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }
}

export { AppletController }