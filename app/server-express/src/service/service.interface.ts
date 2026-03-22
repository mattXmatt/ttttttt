/* Service's Data Transfer Object interfaces */

/*
* This DTO represents the information given from a service to the front
*/
export interface ServiceDto {
    id: string;
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string | null;
    websiteUrl: string;
    isWebhook: boolean;
    webhookUrl?: string | null;
    webhookSecret?: string | null;
    providerId: string;
    supportWebhooks?: boolean;
    createdAt: Date;
}

/*
* This DTO represents the information needed to create a service
*/
export interface CreateServiceDto {
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string;
    websiteUrl: string;
    isWebhook?: boolean;
    webhookUrl?: string;
    webhookSecret?: string;
    providerId: string;
}

/*
* This DTO represents the information needed to update a service
*/
export interface UpdateServiceDto {
    name?: string;
    displayName?: string;
    description?: string;
    iconUrl?: string;
    websiteUrl?: string;
    isWebhook?: boolean;
    webhookUrl?: string;
    webhookSecret?: string;
    providerId?: string;
    createdAt?: Date;
}

/* Service's provider */



/* Service's response interfaces */

export interface ServiceResponse {
    success: boolean;
    message?: string;
    result?: ServiceDto | ServiceDto[];
}