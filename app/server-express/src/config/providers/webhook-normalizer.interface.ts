
// Webhook interface for data normalization (adapt different data from different services into a single type)
// Each service that supports webhooks should implement this

export interface WebhookNormalizerInterface
{
    // event: name ("push", "star", "message")
    // payload: raw payload from the webhook
    // returns: normalized/adapted/formatted data matching the trigger's outputFields
    normalize(event: string, payload: any): Record<string, any>;
}

export abstract class WebhookNormalizer implements WebhookNormalizerInterface
{
    abstract normalize(event: string, payload: any): Record<string, any>;

    protected getValue(obj: any, path: string, defaultValue: any = null): any
    {
        const keys = path.split(".");
        let value = obj;

        for (const key of keys) {
            if (value && typeof value === "object" && key in value) {
                value = value[key];
            } else {
                return defaultValue;
            }
        }
        return value ?? defaultValue;
    }
}
