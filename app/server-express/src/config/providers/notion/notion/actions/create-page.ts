export class CreatePageAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["parentId", "title"]);

        const { parentId, title, content = "" } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Notion OAuth connection required");
        }

        try {
            const pageData: any = {
                parent: { page_id: parentId },
                properties: {
                    title: {
                        title: [{ text: { content: title } }]
                    }
                }
            };

            if (content) {
                pageData.children = [
                    {
                        object: "block",
                        type: "paragraph",
                        paragraph: {
                            rich_text: [{ type: "text", text: { content } }]
                        }
                    }
                ];
            }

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
                throw new Error(`Failed to create page: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                pageId: data.id,
                url: data.url
            };
        } catch (error) {
            console.error("Notion create page error:", error);
            throw error;
        }
    }
}

export default new CreatePageAction();
