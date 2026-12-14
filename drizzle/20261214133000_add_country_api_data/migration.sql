ALTER TABLE "countries"
ADD COLUMN "api_data" jsonb NOT NULL DEFAULT '{}'::jsonb;