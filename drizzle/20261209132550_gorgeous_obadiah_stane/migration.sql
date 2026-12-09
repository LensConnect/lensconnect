ALTER TABLE "users" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "last_ip" varchar(45);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_country_code" char(2);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_country" varchar(120);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_city" varchar(120);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_region" varchar(120);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_timezone" varchar(100);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_latitude" double precision;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_longitude" double precision;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_is_vpn_or_proxy" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ip_location_updated_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "users_ip_location_idx" ON "users" ("ip_country_code","ip_city");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_ip_country_code_countries_code_fkey" FOREIGN KEY ("ip_country_code") REFERENCES "countries"("code");