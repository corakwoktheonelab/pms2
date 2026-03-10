import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: ".",
  datasource: {
    url: env("TENANT_DATABASE_URL"),
  },
});
