export class UpdatePageAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["pageId"]);

        const { pageId, title } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Notion OAuth connection required");
        }

        try {
            const updateData: any = { properties: {} };

            if (title) {
                updateData.properties.title = {
                    title: [{ text: { content: title } }]
                };
            }

            const response = await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
                method: "PATCH",
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Notion-Version": "2022-06-28",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(updateData)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to update page: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                pageId: data.id
            };
        } catch (error) {
            console.error("Notion update page error:", error);
            throw error;
        }
    }
}

export default new UpdatePageAction();
