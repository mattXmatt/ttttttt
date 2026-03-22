export class FileSharedTrigger {
    async execute(connection: any, configuration: any): Promise<{ triggered: boolean; data?: Record<string, any> }> {
        throw new Error("OneDrive file shared trigger requires webhook configuration");
    }
}

export default new FileSharedTrigger();
