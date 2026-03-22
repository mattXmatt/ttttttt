// Replaces {{trigger.field}} and {{config.field}} variables with actual values
// Used in action configurations to pass data from triggers

export class VariableReplacer
{
    // Replace all variables in an object/string
    static replace(obj: any, context: any): any
    {
        if (typeof obj === "string")
            return this.replaceString(obj, context);

        if (Array.isArray(obj))
            return obj.map((item) => this.replace(item, context));

        if (typeof obj === "object" && obj !== null) {
            const result: Record<string, any> = {};
            for (const [key, value] of Object.entries(obj))
                result[key] = this.replace(value, context);
            return result;
        }
        return obj;
    }

    // replace variables in a string
    // works with: {{trigger.field}}, {{config.field}}, {{previous.0.field}}
    private static replaceString(str: string, context: any): string
    {
        return str.replace(/\{\{([^}]+)\}\}/g, (match, path) => {
            const value = this.getValueByPath(context, path.trim());
            return value !== undefined ? String(value) : match;
        });
    }

    // Get value from context using dot notation path
    // example: "trigger.artistName" from { trigger: { artistName: "Sleep Token" } }
    private static getValueByPath(context: any, path: string): any
    {
        const parts = path.split(".");
        let value = context;

        for (const part of parts) {
            if (value && typeof value === "object" && part in value) {
                value = value[part];
            } else {
                return undefined;
            }
        }
        return value;
    }
}
