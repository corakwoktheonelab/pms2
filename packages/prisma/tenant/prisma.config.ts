import path from "node:path";
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

dotenv.config({
  path: path.resolve(process.cwd(), "../../.env"),
});

export default defineConfig({
  schema: "./schema.prisma",
  datasource: {
    url:
      process.env.TENANT_DATABASE_URL ??
      "postgres://postgres:postgres@localhost:5432/postgres",
  },
});
