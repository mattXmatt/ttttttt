export class AddToDatabaseAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["databaseId", "title"]);

        const { databaseId, title } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Notion OAuth connection required");
        }

        try {
            const pageData: any = {
                parent: { database_id: databaseId },
                properties: {
                    Name: {
                        title: [{ text: { content: title } }]
                    }
                }
            };

            const response = await fetch(`https://api.notion.com/v1/pages`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Notion-Version": "2022-06-28",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(pageData)
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to add to database: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                pageId: data.id,
                url: data.url
            };
        } catch (error) {
            console.error("Notion add to database error:", error);
            throw error;
        }
    }
}

export default new AddToDatabaseAction();
