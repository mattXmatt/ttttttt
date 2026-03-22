import { CreateServiceDto, ServiceDto, UpdateServiceDto } from "./service.interface";
import { ServiceService } from "./service.service";
import { Request, Response } from 'express';

const serviceService = new ServiceService();

export const createServiceController = async (req:  Request<{}, {}, CreateServiceDto>, res: Response) => {
    try {
        const serviceData = req.body;
        const service = await serviceService.addNewService(serviceData);
        res.status(201).json(service);
    } catch (error: any) {
        res.status(400).json({"message": error.message})
    }
};

export const getServiceByIdController = async (req: Request<{id: string}, {}, string>, res: Response) => {
    try {
        console.log(req.params.id);
        const serviceId =  req.params.id;
        const service = await serviceService.getServiceFromId(serviceId);
        res.status(200).json(service);
    } catch (error: any) {
        res.status(500).json({ message: 'Internal Server Error' });
    }
}

export const getServiceByNameController = async (req: Request<{name: string}, {}, string>, res: Response) => {
    try {
        const serviceName =  req.params.name;
        const service = await serviceService.getServiceFromName(serviceName);
        res.status(200).json(service);
    } catch (error: any) {
        res.status(500).json({ message: 'Internal Server Error' });
    }
}

export const getServicesController = async (req: Request, res: Response) => {
    try {
        const service = await serviceService.getServices();
        res.status(200).json(service)
    } catch (error: any) {
        res.status(500).json({ message: 'Internal Server Error' });
    }
}

export const updateServiceController = async (req: Request<{id: string}, {}, UpdateServiceDto>, res: Response) => {
    try {
        const serviceId =  req.params.id;
        const serviceData = req.body;
        const updatedService = await serviceService.updateService(serviceId, serviceData);
        res.status(200).json(updatedService);
    } catch (error: any) {
        if (error.message.includes("not found")) {
            return res.status(404).json({ message: error.message });
        }
        res.status(400).json({ message: error.message });
    }
}

export const deleteServiceController = async (req: Request<{id: string}>, res: Response) => {
    try {
        const serviceId = req.params.id;
        await serviceService.removeService(serviceId);
        res.status(204).send();
    } catch (error: any) {
        if (error.message.includes("not found")) {
            return res.status(404).json({ message: error.message });
        }
        res.status(500).json({ message: "Erreur serveur lors de la suppression." });
    }
}
