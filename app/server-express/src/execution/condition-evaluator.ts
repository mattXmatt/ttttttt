// Evaluates the "What" conditions on trigger data
// Example: Only trigger if artist === "Sleep Token", which should be the artist by default...

export class ConditionEvaluator
{
    // Evaluate all conditions
    static evaluate(conditions: any, data: Record<string, any>): boolean
    {
        const conditionArray = conditions.conditions;
        if (!conditions || !conditionArray)
            return true;
        for (const condition of conditionArray)
            if (!this.evaluateCondition(condition, data))
                return false;
        return true;
    }

    // Evaluate a single condition
    private static evaluateCondition(
        condition: {
            field: string;
            operator: string;
            value: any;
            caseSensitive?: boolean;
        },
        data: Record<string, any>
    ): boolean
    {
        const fieldValue = this.getNestedValue(data, condition.field);
        const expectedValue = condition.value;
        const caseSensitive = condition.caseSensitive ?? true;

        switch (condition.operator) {
            case "equals":
                return this.compareEquals(fieldValue, expectedValue, caseSensitive);

            case "not_equals":
                return !this.compareEquals(fieldValue, expectedValue, caseSensitive);

            case "contains":
                return this.compareContains(fieldValue, expectedValue, caseSensitive);

            case "not_contains":
                return !this.compareContains(fieldValue, expectedValue, caseSensitive);

            case "greater_than":
                return Number(fieldValue) > Number(expectedValue);

            case "less_than":
                return Number(fieldValue) < Number(expectedValue);

            case "matches_regex":
                const regex = new RegExp(expectedValue, caseSensitive ? "" : "i");
                return regex.test(String(fieldValue));

            default:
                console.warn("Unknown operator", {operator: condition.operator});
                return false;
        }
    }

    // Get nested value from object using dot notation
    // example: "artist.name" from { artist: { name: "Sleep Token" } }
    private static getNestedValue(obj: any, path: string): any
    {
        const keys = path.split(".");
        let value = obj;

        for (const key of keys) {
            if (value && typeof value === "object" && key in value) {
                value = value[key];
            } else {
                return undefined;
            }
        }
        return value;
    }

    // Compare equiliribium... I mean equality with optional case sensitivity
    private static compareEquals(value: any, expected: any, caseSensitive: boolean):
        boolean
    {
        if (typeof value === "string" && typeof expected === "string")
            if (!caseSensitive)
                return value.toLowerCase() === expected.toLowerCase();
        return value === expected;
    }

    // Compare if string contains substring
    private static compareContains(value: any, expected: any, caseSensitive: boolean):
        boolean
    {
        const valueStr = String(value);
        const expectedStr = String(expected);

        if (!caseSensitive)
            return valueStr.toLowerCase().includes(expectedStr.toLowerCase());
        return valueStr.includes(expectedStr);
    }
}
