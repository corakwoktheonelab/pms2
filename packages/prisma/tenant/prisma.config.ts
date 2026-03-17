import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(configDir, "../../..");
const composedSchemaPath = path.join(configDir, ".composed.schema.prisma");

function composeTenantSchema() {
  const baseSchemaPath = path.join(configDir, "schema.prisma");
  const modulesDir = path.join(configDir, "modules");
  const moduleFiles = fs
    .readdirSync(modulesDir)
    .filter((entry) => entry.endsWith(".prisma"))
    .sort((a, b) => a.localeCompare(b));

  const sections = [
    fs.readFileSync(baseSchemaPath, "utf8").trimEnd(),
    ...moduleFiles.map((file) => fs.readFileSync(path.join(modulesDir, file), "utf8").trim()),
  ].filter(Boolean);

  fs.writeFileSync(composedSchemaPath, `${sections.join("\n\n")}\n`);
}

dotenv.config({
  path: path.join(repoRoot, ".env"),
});

composeTenantSchema();

export default defineConfig({
  schema: composedSchemaPath,
  datasource: {
    url:
      process.env.TENANT_DATABASE_URL ??
      "postgres://postgres:postgres@localhost:5432/postgres",
  },
});
