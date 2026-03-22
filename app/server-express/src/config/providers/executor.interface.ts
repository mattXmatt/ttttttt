// Base interface that all trigger executors must implement
// Each trigger file in providers/service/executors/triggers/ implements this
// Think of the plugins in arcade...

export interface ExecutorInterface
{
   // Execute the trigger/action

   // connection => the OAuth connection for this service
   // configuration => User-configured parameters from triggers.json
   // data: any

    execute(connection: any, configuration: any): Promise<any>;
}

// base class with helper methods
// all trigger and actions should extend this
export abstract class Executor implements ExecutorInterface
{
    abstract execute(connection: any, configuration: any): Promise<any>;

    // make authenticated API request
    protected async fetchWithAuth(url: string, connection: any, options: RequestInit = {}):
        Promise<Response>
    {
        const headers = new Headers(options.headers);

        // add the OAuth bearer token if available
        if (connection?.accessToken)
            headers.set("Authorization", `Bearer ${connection.accessToken}`);
        return fetch(url, {...options, headers });
    }

    // check if text matches (case-insensitive option)
    protected textMatches(text: string, pattern: string, matchType: "exact" | "contains" = "exact",
        caseSensitive: boolean = false): boolean
    {
        const textNormalized = caseSensitive ? text : text.toLowerCase();
        const patternNormalized = caseSensitive ? pattern : pattern.toLowerCase();

        if (matchType === "exact")
            return textNormalized === patternNormalized;
        else
            return textNormalized.includes(patternNormalized);
    }

    // validate required config fields
    protected validateConfig(config: any, requiredFields: string[]): void
    {
        for (const field of requiredFields)
            if (!config[field])
                throw new Error(`Missing required configuration: ${field}`);
    }
}
