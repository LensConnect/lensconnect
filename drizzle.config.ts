import {defineConfig} from 'drizzle-kit';
import'dotenv/config';

export default defineConfig({
  dialect: 'postgresql',
  schema: './app/src/db/schema.ts',
  out: './drizzle',
  extensionsFilters: ['postgis'],
  dbCredentials: {
    url: process.env.DATABASE_URL!,
    ssl:{
      rejectUnauthorized:true,
    }
  },
});
