import { ProviderRepository } from "./provider.repository";
import { ProviderDto, CreateProviderDto, UpdateProviderDto, ResponseProvider } from "./provider.interface";

export class ProviderService {

    private providerRepository: ProviderRepository;

    constructor() {
        this.providerRepository = new ProviderRepository();
    }

    async createProvider(data: CreateProviderDto): Promise<ResponseProvider> {
        try {
            const newProvider = await this.providerRepository.createProvider(data);
            return newProvider;
        } catch (error: any) {
            console.error("Error on create provider service: ", error);
            return { success: false, message: "Failed to create provider" };
        }
    }

    async updateProvider(id: string, data: UpdateProviderDto): Promise<ResponseProvider> {
        try {
            const providerToUpdate: ProviderDto | null = await this.providerRepository.getProviderById(id).then(r => r.result as ProviderDto);
            if (!providerToUpdate) {
                return { success: false, message: "Provider not found." };
            }
            const updatedProvider: ProviderDto = await this.providerRepository.updateProvider(id, data).then(r => r.result as ProviderDto);
            return { success: true, result: updatedProvider };
        } catch (error: any) {
            console.error("Error on update provider service: ", error);
            return { success: false, message: "Failed to update provider" };
        }
    }

    async deleteProvider(id: string): Promise<ResponseProvider> {
        try {
            const existingProvider: ProviderDto | null = await this.providerRepository.getProviderById(id).then(r => r.result as ProviderDto);
            if (!existingProvider) {
                return { success: false, message: "Provider not found." };
            }
            const deletedProvider: ProviderDto = await this.providerRepository.deleteProvider(id).then(r => r.result as ProviderDto);
            return { success: true, result: deletedProvider };
        } catch (error: any) {
            console.error("Error on delete provider service: ", error);
            return { success: false, message: "Failed to delete provider" };
        }
    }

    async getProviderById(id: string): Promise<ResponseProvider> {
        try {
            const provider: ProviderDto | null = await this.providerRepository.getProviderById(id).then(r => r.result as ProviderDto);
            if (!provider) {
                return { success: false, message: "Provider not found." };
            }
            return { success: true, result: provider };
        } catch (error: any) {
            console.error("Error on get provider by id service: ", error);
            return { success: false, message: "Failed to get provider" };
        }
    }

    async getAllProviders(): Promise<ResponseProvider> {
        try {
            const providers: ProviderDto[] | null = await this.providerRepository.getAllProviders().then(r => r.result as ProviderDto[]);
            if (!providers) {
                return { success: true, result: [] };
            }
            return { success: true, result: providers };
        } catch (error: any) {
            console.error("Error on get all providers service: ", error);
            return { success: false, message: "Failed to get providers" };
        }
    }

    async getProviderByName(name: string): Promise<ResponseProvider> {
        try {
            const provider: ProviderDto | null = await this.providerRepository.getProviderByName(name).then(r => r.result as ProviderDto);
            if (!provider) {
                return { success: false, message: "Provider not found." };
            }
            return { success: true, result: provider };
        } catch (error: any) {
            console.error("Error on get provider by name service: ", error);
            return { success: false, message: "Failed to get provider" };
        }
    }
}
