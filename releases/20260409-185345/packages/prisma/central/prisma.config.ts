/* prisma.config.ts
   generator of prisma
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineConfig, env } from "prisma/config";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(configDir, "../../..");
const selectedEnvPath = String(process.env.DOTENV_CONFIG_PATH ?? process.env.OS_ENV_FILE ?? "").trim();
const envCandidates = [
  selectedEnvPath ? path.resolve(process.cwd(), selectedEnvPath) : null,
  path.join(repoRoot, ".env.local"),
  path.join(repoRoot, ".env"),
].filter((value): value is string => Boolean(value));

for (const envPath of new Set(envCandidates)) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

export default defineConfig({
  schema: "./schema.prisma",
  datasource: {
    url: env("CENTRAL_DATABASE_URL"),
  },
});
