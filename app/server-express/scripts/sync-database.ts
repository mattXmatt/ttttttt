import { SqlSyncService } from "../src/config/sql-sync.service";

async function main() {
    try {
        await SqlSyncService.syncAll();
        process.exit(0);
    } catch (error) {
        process.exit(1);
    }
}

main();