export class UploadFileAction {
    validateConfig(config: Record<string, any>, required: string[]) {
        for (const key of required) {
            if (!config[key]) {
                throw new Error(`Missing required config field: ${key}`);
            }
        }
    }

    async execute(connection: any, configuration: any): Promise<Record<string, any>> {
        this.validateConfig(configuration, ["fileName", "content"]);

        const { fileName, content, mimeType = "text/plain", folderId } = configuration;
        const accessToken = connection?.accessToken;

        if (!accessToken) {
            throw new Error("Google Drive OAuth connection required");
        }

        try {
            const metadata: any = {
                name: fileName,
                mimeType
            };

            if (folderId) {
                metadata.parents = [folderId];
            }

            const boundary = "=====boundary=====";
            const delimiter = `\r\n--${boundary}\r\n`;
            const closeDelim = `\r\n--${boundary}--`;

            const multipartBody =
                delimiter +
                "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
                JSON.stringify(metadata) +
                delimiter +
                `Content-Type: ${mimeType}\r\n\r\n` +
                content +
                closeDelim;

            const response = await fetch(
                `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink`,
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${accessToken}`,
                        "Content-Type": `multipart/related; boundary=${boundary}`
                    },
                    body: multipartBody
                }
            );

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Failed to upload file: ${response.status} - ${error}`);
            }

            const data: any = await response.json();

            return {
                success: true,
                fileId: data.id,
                webViewLink: data.webViewLink
            };
        } catch (error) {
            console.error("Drive upload file error:", error);
            throw error;
        }
    }
}

export default new UploadFileAction();
