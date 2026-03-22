import * as fs from "fs";
import * as path from "path";

const PROVIDERS_DIR = path.resolve(process.cwd(), "src/config/providers");
const SQL_DIR = path.resolve(process.cwd(), "prisma/sql");

function escapeSql(val: any): string {
    if (val === null || val === undefined) return "NULL";
    if (typeof val === "boolean") return val ? "true" : "false";
    if (typeof val === "number") return val.toString();
    if (typeof val === "object") return "'" + JSON.stringify(val).replace(/'/g, "''") + "'::jsonb";
    return "'" + String(val).replace(/'/g, "''") + "'";
}

function escapeArray(arr: string[]): string {
    if (!arr || arr.length === 0) return "ARRAY[]::text[]";
    const items = arr.map(item => "'" + item.replace(/'/g, "''") + "'").join(", ");
    return "ARRAY[" + items + "]::text[]";
}

function generate() {
    if (!fs.existsSync(SQL_DIR)) fs.mkdirSync(SQL_DIR, { recursive: true });

    const providers: string[] = [];
    const services: string[] = [];
    const events: string[] = [];

    if (!fs.existsSync(PROVIDERS_DIR)) return;

    const providerDirs = fs.readdirSync(PROVIDERS_DIR, { withFileTypes: true })
        .filter(dir => dir.isDirectory())
        .map(dir => dir.name);

    for (const providerName of providerDirs) {
        const providerPath = path.join(PROVIDERS_DIR, providerName, "provider.json");
        if (fs.existsSync(providerPath)) {
            const p = JSON.parse(fs.readFileSync(providerPath, "utf-8"));
            const rawScopes = p.defaultScope || "";
            const scopes = typeof rawScopes === "string" ? rawScopes.split(",").filter((s: string) => s.trim().length > 0) : rawScopes;
            
            providers.push(`(${escapeSql(p.name)}, ${escapeSql(p.name)}, ${escapeSql(p.displayName)}, ${escapeSql(p.description)}, ${escapeSql(p.iconUrl || null)}, ${escapeSql(p.websiteUrl || "")}, ${escapeSql(p.requiresOAuth || false)}, ${escapeSql(p.oauthProvider || null)}, ${escapeSql(p.authorizationUrl || null)}, ${escapeSql(p.tokenUrl || null)}, ${escapeSql(p.userInfoUrl || null)}, ${escapeArray(scopes)}, NULL, ${escapeSql(p.isActive !== false)}, NOW())`);
        }

        const serviceDirs = fs.readdirSync(path.join(PROVIDERS_DIR, providerName), { withFileTypes: true })
            .filter(dir => dir.isDirectory())
            .map(dir => dir.name);

        for (const serviceDir of serviceDirs) {
            const servicePath = path.join(PROVIDERS_DIR, providerName, serviceDir, "service.json");
            if (fs.existsSync(servicePath)) {
                const s = JSON.parse(fs.readFileSync(servicePath, "utf-8"));
                
                services.push(`(${escapeSql(s.name)}, ${escapeSql(s.name)}, ${escapeSql(s.displayName)}, ${escapeSql(s.description)}, ${escapeSql(s.iconUrl || null)}, ${escapeSql(s.websiteUrl || "")}, ${escapeSql(s.isWebhook || false)}, ${escapeSql(s.webhookUrl || null)}, ${escapeSql(s.webhookSecret || null)}, ${escapeSql(providerName)}, NOW())`);
                
                const processEvents = (folderName: string, type: string) => {
                    const folderPath = path.join(PROVIDERS_DIR, providerName, serviceDir, folderName);
                    if (fs.existsSync(folderPath)) {
                        for (const file of fs.readdirSync(folderPath).filter(f => f.endsWith(".json"))) {
                            const e = JSON.parse(fs.readFileSync(path.join(folderPath, file), "utf-8"));
                            
                            // ICI ON UTILISE s.name POUR GARANTIR LA CORRESPONDANCE PARFAITE
                            events.push(`(${escapeSql(e.id)}, ${escapeSql(s.name)}, ${escapeSql(e.name)}, ${escapeSql(e.description)}, '${type}'::"StepType", ${escapeSql(e.parametersSchema || {})}, ${escapeSql(e.pollInterval || null)}, NOW())`);
                        }
                    }
                };

                processEvents("triggers", "TRIGGER");
                processEvents("actions", "ACTION");
            }
        }
    }

    if (providers.length) {
        fs.writeFileSync(path.join(SQL_DIR, "providers.sql"), `INSERT INTO "Provider" ("id", "name", "displayName", "description", "iconUrl", "websiteUrl", "requiresOAuth", "oauthProvider", "authorizationUrl", "tokenUrl", "userInfoUrl", "defaultScope", "oauthParams", "isActive", "updatedAt") VALUES\n${providers.join(",\n")}\nON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "displayName" = EXCLUDED."displayName", "description" = EXCLUDED."description", "iconUrl" = EXCLUDED."iconUrl", "websiteUrl" = EXCLUDED."websiteUrl", "requiresOAuth" = EXCLUDED."requiresOAuth", "oauthProvider" = EXCLUDED."oauthProvider", "authorizationUrl" = EXCLUDED."authorizationUrl", "tokenUrl" = EXCLUDED."tokenUrl", "userInfoUrl" = EXCLUDED."userInfoUrl", "defaultScope" = EXCLUDED."defaultScope", "oauthParams" = EXCLUDED."oauthParams", "isActive" = EXCLUDED."isActive", "updatedAt" = NOW();`);
    }

    if (services.length) {
        fs.writeFileSync(path.join(SQL_DIR, "services.sql"), `INSERT INTO "Service" ("id", "name", "displayName", "description", "iconUrl", "websiteUrl", "isWebhook", "webhookUrl", "webhookSecret", "providerId", "updatedAt") VALUES\n${services.join(",\n")}\nON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "displayName" = EXCLUDED."displayName", "description" = EXCLUDED."description", "iconUrl" = EXCLUDED."iconUrl", "websiteUrl" = EXCLUDED."websiteUrl", "isWebhook" = EXCLUDED."isWebhook", "webhookUrl" = EXCLUDED."webhookUrl", "webhookSecret" = EXCLUDED."webhookSecret", "providerId" = EXCLUDED."providerId", "updatedAt" = NOW();`);
    }

    if (events.length) {
        fs.writeFileSync(path.join(SQL_DIR, "events.sql"), `INSERT INTO "Event" ("id", "serviceId", "name", "description", "type", "parametersSchema", "pollInterval", "updatedAt") VALUES\n${events.join(",\n")}\nON CONFLICT ("id") DO UPDATE SET "serviceId" = EXCLUDED."serviceId", "name" = EXCLUDED."name", "description" = EXCLUDED."description", "type" = EXCLUDED."type", "parametersSchema" = EXCLUDED."parametersSchema", "pollInterval" = EXCLUDED."pollInterval", "updatedAt" = NOW();`);
    }
}

generate();