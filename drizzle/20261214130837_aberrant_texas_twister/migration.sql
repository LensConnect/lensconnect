ALTER TABLE "countries" ADD COLUMN "api_data" jsonb DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "countries" ALTER COLUMN "locale" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "countries" ALTER COLUMN "enabled" DROP NOT NULL;