// prisma.config.ts
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const repoRootEnvPath = fileURLToPath(new URL("../../.env", import.meta.url));

for (const envPath of [repoRootEnvPath]) {
  if (!existsSync(envPath)) {
    continue;
  }

  dotenv.config({ path: envPath, override: false });
}

export default defineConfig({});
