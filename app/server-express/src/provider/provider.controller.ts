import { ProviderService } from "./provider.service";
import { ProviderDto, CreateProviderDto, UpdateProviderDto, ResponseProvider } from "./provider.interface";
import { Request, Response } from "express";

const providerService = new ProviderService();

class ProviderController {

    static async createProvider(req: Request<{}, {}, CreateProviderDto>, res: Response) {
        try {
            const data: CreateProviderDto = req.body;
            const response: ResponseProvider = await providerService.createProvider(data);

            if (response.success) {
                return res.status(201).json({ response });
            }
            return res.status(400).json({ response });
        } catch (error: any) {
            console.error("Error on create provider controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async updateProvider(req: Request<{ id: string }, {}, UpdateProviderDto>, res: Response) {
        try {
            const id: string = req.params.id;
            const data: UpdateProviderDto = req.body;
            const response: ResponseProvider = await providerService.updateProvider(id, data);

            if (!response.success) {
                if (response.message === "Provider not found") {
                    return res.status(404).json({ response });
                }
                return res.status(500).json({ response });
            }

            return res.status(200).json({ response });
        } catch (error) {
            console.error("Error on update provider controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getProviderById(req: Request<{ id: string }>, res: Response) {
        try {
            const id: string = req.params.id;
            const response: ResponseProvider = await providerService.getProviderById(id);

            if (!response.success) {
                return res.status(404).json({ response });
            }
            return res.status(200).json({ response });
        } catch (error) {
            console.error("Error on get provider by id controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getAllProviders(req: Request, res: Response) {
        try {
            const response: ResponseProvider = await providerService.getAllProviders();

            if (!response.success) {
                return res.status(400).json({ response });
            }
            return res.status(200).json({ response });
        } catch (error) {
            console.error("Error on get all providers controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async getProviderByName(req: Request<{ name: string }>, res: Response) {
        try {
            const name: string = req.params.name;
            const response: ResponseProvider = await providerService.getProviderByName(name);

            if (!response.success) {
                return res.status(404).json({ response });
            }
            return res.status(200).json({ response });
        } catch (error) {
            console.error("Error on get provider by name controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }

    static async deleteProvider(req: Request<{ id: string }>, res: Response) {
        try {
            const id: string = req.params.id;
            const response: ResponseProvider = await providerService.deleteProvider(id);

            if (!response.success) {
                if (response.message === "Provider not found") {
                    return res.status(404).json({ response });
                }
                return res.status(500).json({ response });
            }
            return res.status(200).json({ response });
        } catch (error) {
            console.error("Error on delete provider controller: ", error);
            res.status(500).json({ message: 'Internal Server Error' });
        }
    }
}

export { ProviderController };
