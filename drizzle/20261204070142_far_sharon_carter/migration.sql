ALTER TABLE "users" ADD COLUMN "preferredLocale" varchar(20) DEFAULT 'en-NG';--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "preferred_locale";