// provider config type

export interface ProviderConfig {
    id: string;
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string;
    websiteUrl?: string;
    requiresOAuth: boolean;
    oauthProvider?: string;
    authorizationUrl?: string;
    tokenUrl?: string;
    userInfoUrl?: string;
    defaultScope?: string[];
    oauthParams?: Record<string, string>;
    isActive: boolean;
}

// service config type

export interface ServiceConfig {
    id: string;
    providerId: string;
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string;
    websiteUrl?: string;
    requiresOAuth: boolean;
    oauthProvider?: string;
    authorizationUrl?: string;
    tokenUrl?: string;
    userInfoUrl?: string;
    defaultScope?: string[];
    supportWebhooks: boolean;
    webhookEvents?: string[];
    isActive: boolean;
}

// event param schema types

// Either find a way to get a type and handle it automatically or do it manually... too tired to think...

export interface ParameterSchema {
    type: "string" | "number" | "boolean" | "date" | "select" | "multiselect" | "json";
    label: string;
    description?: string;
    required?: boolean;
    default?: any;
    placeholder?: string;
    min?: number;
    max?: number;
    options?: Array<{ value: string; label: string }>;
    validation?: {
        pattern?: string;
        minLength?: number;
        maxLength?: number;
        custom?: string; // for a ref to a checker function, in case...
    };
}

export interface EventOutputField {
    key: string;
    type: "string" | "number" | "boolean" | "date" | "object" | "array";
    label: string;
    description?: string;
    example?: any;
}

// trigger conf type

export interface TriggerConfig {
    id: string;
    serviceId: string;
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string;
    pollInterval?: number; // in sec, null for webhook-based triggers
    webhookPath?: string; // for webhook-based triggers
    parametersSchema?: Record<string, ParameterSchema>;
    outputFields?: EventOutputField[]; // what data this trigger provides
    requiresConnection: boolean;
    isActive: boolean;
    examples?: Array<{
        title: string;
        description: string;
        configuration: Record<string, any>;
    }>;
}

// Action config type

export interface ActionConfig {
    id: string;
    serviceId: string;
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string;
    parametersSchema?: Record<string, ParameterSchema>;
    inputFields?: EventOutputField[]; // data this action can receive
    outputFields?: EventOutputField[]; // data this action provides (for chain reaction)
    requiresConnection: boolean;
    isActive: boolean;
    examples?: Array<{
        title: string;
        description: string;
        configuration: Record<string, any>;
    }>;
}

// condition type (the "What" in IFTTT)

export interface ConditionConfig {
    field: string; // to ref a field from trigger output
    operator: "equals" | "not_equals" | "contains" | "not_contains" | "greater_than" | "less_than" | "matches_regex";
    value: any;
    caseSensitive?: boolean;
}

// Timing type (the "When" in IFTTT)

export interface TimingConfig {
    type: "immediate" | "delay" | "schedule" | "specific_date";
    delayMinutes?: number; // for delay type
    schedule?: string; // cron expression for schedule type
    specificDate?: string; // ISO date string for specific_date type
    timezone?: string; // for schedule/specific_date (yeah i have a big brain... (im going crazy thinking about any last bit of details...))
}

// AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARHH (nobody will read that anyway...)

// Applet Configuration types

export interface AppletStepConfig {
    type: "trigger" | "action";
    eventId: string; // ref to trigger or action ID
    serviceId: string;
    configuration?: Record<string, any>; // params for the event
    conditions?: ConditionConfig[]; // Additional conditions (What)
    timing?: TimingConfig; // when this step should execute
}

export interface PrebuiltAppletConfig {
    id: string;
    name: string;
    displayName: string;
    description: string;
    iconUrl?: string;
    category?: string;
    tags?: string[];
    author?: string; // "official" or user ID (and by official I mean MODZ)
    isPublic: boolean;
    isActive: boolean;
    requiredServices: string[]; // List of service IDs needed
    steps: AppletStepConfig[];
    configurationTemplate?: Record<string, ParameterSchema>; // user-configurable parameters
    examples?: Array<{
        title: string;
        description: string;
        configuration: Record<string, any>;
    }>;
    createdAt?: string;
    updatedAt?: string;
}

// well well well, look at how all the pieces fit together...

// runtime types (for execution)

export interface TriggerData {
    triggerId: string;
    timestamp: number;
    data: Record<string, any>; // The actual data from the trigger
    metadata?: {
        source: string;
        originalPayload?: any;
    };
}

export interface ActionResult {
    actionId: string;
    success: boolean;
    timestamp: number;
    data?: Record<string, any>; // output data from the action
    error?: string;
}

export interface AppletExecutionContext {
    appletId: string;
    userId: number;
    triggerData: TriggerData;
    stepResults: ActionResult[];
    variables: Record<string, any>; // for data passing between steps
}
