/**
 * Test Helpers
 *
 * Utility functions for common test operations
 */

/**
 * Wait for a specified duration
 */
export const wait = (ms: number): Promise<void> => {
    return new Promise(resolve => setTimeout(resolve, ms));
};

/**
 * Create a mock OAuth connection
 */
export const createMockConnection = (provider: string, accessToken?: string) => {
    return {
        accessToken: accessToken || `${provider}_access_token`,
        refreshToken: `${provider}_refresh_token`,
        provider
    };
};

/**
 * Create a mock event (trigger or action)
 */
export const createMockEvent = (type: 'TRIGGER' | 'ACTION', serviceName: string, eventName: string) => {
    return {
        type,
        service: { name: serviceName },
        name: eventName,
        pollInterval: type === 'TRIGGER' ? 60 : undefined
    };
};

/**
 * Create a variable replacement context
 */
export const createVariableContext = (
    trigger: any = {},
    config: any = {},
    actions: Record<number, any> = {}
) => {
    return {
        trigger,
        config,
        action: actions
    };
};

/**
 * Normalize whitespace for comparison
 */
export const normalizeWhitespace = (str: string): string => {
    return str.replace(/\s+/g, ' ').trim();
};

/**
 * Deep clone an object
 */
export const deepClone = <T>(obj: T): T => {
    return JSON.parse(JSON.stringify(obj));
};

/**
 * Check if an object is empty
 */
export const isEmpty = (obj: any): boolean => {
    return Object.keys(obj).length === 0;
};

/**
 * Generate a random string
 */
export const randomString = (length: number = 10): string => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

/**
 * Generate a random email
 */
export const randomEmail = (): string => {
    return `${randomString(8)}@example.com`;
};

/**
 * Assert that an array contains an item matching a predicate
 */
export const assertContains = <T>(
    array: T[],
    predicate: (item: T) => boolean,
    message?: string
): void => {
    const found = array.some(predicate);
    if (!found) {
        throw new Error(message || 'Array does not contain expected item');
    }
};

/**
 * Assert that an object has required properties
 */
export const assertHasProperties = (obj: any, properties: string[]): void => {
    for (const prop of properties) {
        if (!(prop in obj)) {
            throw new Error(`Object is missing required property: ${prop}`);
        }
    }
};

/**
 * Mock console methods for testing
 */
export const mockConsole = () => {
    const originalConsole = { ...console };
    const logs: string[] = [];
    const errors: string[] = [];
    const warns: string[] = [];

    console.log = jest.fn((...args) => logs.push(args.join(' ')));
    console.error = jest.fn((...args) => errors.push(args.join(' ')));
    console.warn = jest.fn((...args) => warns.push(args.join(' ')));

    return {
        logs,
        errors,
        warns,
        restore: () => {
            console.log = originalConsole.log;
            console.error = originalConsole.error;
            console.warn = originalConsole.warn;
        }
    };
};

/**
 * Create a date in ISO format for testing
 */
export const createISODate = (daysOffset: number = 0): string => {
    const date = new Date();
    date.setDate(date.getDate() + daysOffset);
    return date.toISOString();
};

/**
 * Compare two objects for deep equality
 */
export const deepEqual = (obj1: any, obj2: any): boolean => {
    return JSON.stringify(obj1) === JSON.stringify(obj2);
};

/**
 * Extract specific fields from an object
 */
export const pick = <T extends object, K extends keyof T>(
    obj: T,
    keys: K[]
): Pick<T, K> => {
    const result = {} as Pick<T, K>;
    for (const key of keys) {
        if (key in obj) {
            result[key] = obj[key];
        }
    }
    return result;
};

/**
 * Omit specific fields from an object
 */
export const omit = <T extends object, K extends keyof T>(
    obj: T,
    keys: K[]
): Omit<T, K> => {
    const result = { ...obj };
    for (const key of keys) {
        delete result[key];
    }
    return result;
};
