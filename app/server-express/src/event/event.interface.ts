import { JsonValue } from "@prisma/client/runtime/library";

export interface EventDto {
  id: string;
  serviceId: string;
  name: string;
  displayName: string | null;
  description: string | null;
  type: EventType;
  parametersSchema?: Record<string, any> | null;
  pollInterval?: number | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateEventDto {
  serviceId: string;
  name: string;
  description: string;
  type: EventType;
  parametersSchema?: Record<string, any> | null;
}

export interface UpdateEventDto {
  name?: string;
  description?: string;
  type?: EventType;
  parametersSchema?: Record<string, any> | null;
}

export interface ResponseEvent {
  success: boolean;
  message?: string;
  result?: EventDto | EventDto[];
}

export enum EventType {
  TRIGGER = "TRIGGER",
  ACTION = "ACTION"
}
