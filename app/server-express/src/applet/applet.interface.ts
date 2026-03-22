/*
* Applet's Data Transfer Object
*/

export interface AppletDto {
    id: string;
    name: string;
    displayName: string | null;
    userId: string | null;
    description: string | null;
    author: string | null;
    tags: string[];
    isPublic: boolean;
    isActive: boolean;
    requiredServices: any[];
    steps: AppletStepDto[];
    parameters: Record<string, any> | null;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface CreateAppletDto {
  name: string;
  displayName?: string;
  userId?: string;
  description?: string | null;
  author?: string | null;
  tags?: string[];
  steps: CreateAppletStepDto[];
  isPublic?: boolean;
  isActive?: boolean;
  requiredServices?: any[];
  parameters?: Record<string, any> | null;
}

export interface UpdateAppletDto {
    name?: string;
    displayName?: string;
    description?: string | null;
    tags?: string[];
    author?: string | null;
    isPublic?: boolean;
    isActive?: boolean;
    requiredServices?: string[];
    steps?: AppletStepDto[];
    parameters?: Record<string, ParameterDto> | null;
}

export interface ResponseApplet {
    success: boolean;
    message?: string;
    result?: AppletDto[] | AppletDto;
}

/*
*   Applet step Data Transfer Object
*/

export interface AppletStepDto {
    id: string;
    appletId: string;
    type: "trigger" | "action";
    eventId: string;
    serviceId: string;
    connectionId?: string;
    execIndex: number;
    configuration?: Record<string, string | number | boolean | null>;
    conditions?: Record<string, any> | null;
    schedule?: string;
    delayMinutes?: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface CreateAppletStepDto {
    type: "trigger" | "action";
    eventId: string;
    serviceId: string;
    connectionId?: string;
    execIndex: number;
    configuration?: Record<string, string | number | boolean | null>;
    conditions?: Record<string, any> | null;
    schedule?: string;
    delayMinutes?: number;
}

export interface ConditionDto {
    field: string; // to ref a field from trigger output
    operator: "equals" | "not_equals" | "contains" | "not_contains" | "greater_than" | "less_than" | "matches_regex";
    value: number | string | boolean;
    caseSensitive?: boolean;
}

// Timing type (the "When" in IFTTT)

export interface TimingDto {
    type: "immediate" | "delay" | "schedule" | "specific_date";
    delayMinutes?: number; // for delay type
    schedule?: string; // cron expression for schedule type
    specificDate?: string; // ISO date string for specific_date type
    timezone?: string; // for schedule/specific_date (yeah I have a big brain... (im going crazy thinking about any last bit of details...))
}

export interface ParameterDto {
    [key: string]: any;
    type: "string" | "number" | "boolean" | "date" | "select" | "json";
    label: string;
    description?: string;
    required?: boolean;
    default?: string | number | boolean | null;
    placeholder?: string;
    min?: number;
    max?: number;
    options?: Array<{ value: string; label: string }>;
    validation?: {
        pattern?: string;
        minLength?: number;
        maxLength?: number;
        custom?: string;
    };
}