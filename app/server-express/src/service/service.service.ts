import { ServiceRepository } from "./service.repository";
import { ServiceResponse, ServiceDto, UpdateServiceDto, CreateServiceDto } from "./service.interface";

export class ServiceService {
    private serviceService: ServiceRepository;

    constructor() {
        this.serviceService = new ServiceRepository();
    }

    async addNewService(data: CreateServiceDto): Promise<ServiceResponse> {
        const newService = await this.serviceService.createService(data);
        return newService;
    }

    async removeService(id: string): Promise<ServiceResponse> {
        const response = await this.serviceService.deleteService(id);
        return response;
    }

    async updateService(id: string, data: UpdateServiceDto): Promise<ServiceResponse> {
        // here check data
        const response = await this.serviceService.updateService(id, data);
        return response;
    }

    async getServiceFromId(id: string): Promise<ServiceResponse> {
        const response = await this.serviceService.getServiceById(id);
        return response;
    }

    async getServiceFromName(name: string): Promise<ServiceResponse> {
        const response = await this.serviceService.getServiceByName(name);
        return response;
    }

    async getServices(): Promise<ServiceResponse> {
        const response = await this.serviceService.getAllServices();
        return response;
    }
}