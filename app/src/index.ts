import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { relations } from "./db/schema"; // Verify your folder path is correct

const rawUrl = process.env.DATABASE_URL?.trim();
let connectionString =
  rawUrl ||
  "postgresql://postgres:Israel21@localhost:5432/postgres?connect_timeout=10&sslmode=prefer";
let sslConfig: boolean | { rejectUnauthorized: boolean } = false;

if (rawUrl) {
  try {
    const databaseUrl = new URL(rawUrl);
    const sslMode = (
      databaseUrl.searchParams.get("sslmode") ||
      databaseUrl.searchParams.get("ssl-mode")
    )?.toUpperCase();

    databaseUrl.searchParams.delete("sslmode");
    databaseUrl.searchParams.delete("ssl-mode");

    if (sslMode === "REQUIRED" || sslMode === "REQUIRE") {
      sslConfig = { rejectUnauthorized: false };
    }
    connectionString = databaseUrl.toString();
  } catch (error) {
    sslConfig =
      rawUrl.includes("sslmode=require") || rawUrl.includes("ssl-mode=REQUIRED")
        ? { rejectUnauthorized: false }
        : false;
  }
}

const pool = new Pool({
  connectionString,
  ssl: sslConfig,
  max: 10,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 10000,
});

export const db = drizzle({
  client: pool,
  relations: relations,
});
