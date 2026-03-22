import { prisma } from "./prisma";
import * as fs from "fs";
import * as path from "path";

export class SqlSyncService {
    static async syncAll(): Promise<void> {
        const sqlDir = path.resolve(process.cwd(), "prisma/sql");

        if (!fs.existsSync(sqlDir)) {
            console.warn("SQL directory not found:", sqlDir);
            return;
        }

        const files = fs.readdirSync(sqlDir)
            .filter(file => file.endsWith(".sql"))
            .sort();

        for (const file of files) {
            const filePath = path.join(sqlDir, file);
            const sqlContent = fs.readFileSync(filePath, "utf-8");

            const statements = sqlContent
                .split(";")
                .map(stmt => stmt.trim())
                .filter(stmt => stmt.length > 0);

            for (const statement of statements) {
                try {
                    await prisma.$executeRawUnsafe(statement);
                } catch (error) {
                    console.error(`[SQL ERROR] Échec de l'exécution dans ${file}`);
                    console.error("Requête fautive:", statement.substring(0, 100) + "...");
                    console.error("Détail:", error);
                }
            }
        }
        console.info("Synchronisation SQL terminée avec succès !");
    }
}