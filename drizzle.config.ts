import { readFileSync } from 'node:fs';
import { defineConfig } from 'drizzle-kit';
import 'dotenv/config';

const databaseUrl = new URL(process.env.DATABASE_URL!);
const isLocalDatabase = ['localhost', '127.0.0.1', '::1'].includes(databaseUrl.hostname);
let ssl: false | { ca: string } = false;

if (!isLocalDatabase) {
  const caPath = process.env.PG_CA_CERT_PATH;
  if (!caPath) {
    throw new Error('Set PG_CA_CERT_PATH to the Aiven CA certificate file path');
  }
  ssl = { ca: readFileSync(caPath, 'utf8') };
}

export default defineConfig({
  schema: './app/src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  extensionsFilters: ['postgis'],
  dbCredentials: {
    host: databaseUrl.hostname,
    port: Number(databaseUrl.port || 5432),
    user: decodeURIComponent(databaseUrl.username),
    password: decodeURIComponent(databaseUrl.password),
    database: decodeURIComponent(databaseUrl.pathname.slice(1)),
    ssl,
  },
});
