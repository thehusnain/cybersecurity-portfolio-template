import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./tooling/sites/drizzle",
  schema: "./tooling/sites/db/schema.ts",
  dialect: "sqlite",
});
