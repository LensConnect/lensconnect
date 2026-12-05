ALTER TABLE "currency" RENAME TO "currencies";--> statement-breakpoint
ALTER TABLE "booking" RENAME COLUMN "totalPrice" TO "total_price_minor";--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "service_location_id" uuid;--> statement-breakpoint
ALTER TABLE "currencies" RENAME COLUMN "id" TO "symbol";--> statement-breakpoint
ALTER TABLE "job_applications" RENAME COLUMN "bidAmount" TO "bid_amount_minor";--> statement-breakpoint
ALTER TABLE "jobpost" RENAME COLUMN "totalPrice" TO "total_price_minor";--> statement-breakpoint
ALTER TABLE "photographer_profiles" RENAME COLUMN "hourlyRate" TO "hourly_rate_minor";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_email_key";--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "start_at" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "timezone" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "currency_code" char(3) DEFAULT 'NGN' NOT NULL;--> statement-breakpoint
ALTER TABLE "countries" ADD COLUMN "phone_code" varchar(10);--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN "code" char(3);--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN "name" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN "decimal_places" integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN "enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "job_applications" ADD COLUMN "currency_code" char(3);--> statement-breakpoint
ALTER TABLE "jobpost" ADD COLUMN "currency_code" char(3) DEFAULT 'NGN' NOT NULL;--> statement-breakpoint
ALTER TABLE "photographer_locations" ADD COLUMN "timezone" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "photographer_profiles" ADD COLUMN "currency_code" char(3) DEFAULT 'NGN' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "country_code" char(2);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "preferred_currency" char(3);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "preferred_locale" varchar(20) DEFAULT 'en-NG';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "timezone" varchar(100) DEFAULT 'Africa/Lagos';--> statement-breakpoint
ALTER TABLE "currencies" RENAME CONSTRAINT "currency_pkey" TO "currencies_pkey";--> statement-breakpoint
ALTER TABLE "currencies" DROP CONSTRAINT "currencies_pkey";--> statement-breakpoint
ALTER TABLE "currencies" ADD PRIMARY KEY ("code");--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "total_price_minor" SET DATA TYPE bigint USING "total_price_minor"::bigint;--> statement-breakpoint
ALTER TABLE "currencies" ALTER COLUMN "symbol" DROP IDENTITY;--> statement-breakpoint
ALTER TABLE "currencies" ALTER COLUMN "symbol" SET DATA TYPE varchar(10) USING "symbol"::varchar(10);--> statement-breakpoint
ALTER TABLE "job_applications" ALTER COLUMN "bid_amount_minor" SET DATA TYPE bigint USING "bid_amount_minor"::bigint;--> statement-breakpoint
ALTER TABLE "jobpost" ALTER COLUMN "total_price_minor" SET DATA TYPE bigint USING "total_price_minor"::bigint;--> statement-breakpoint
ALTER TABLE "photographer_locations" ALTER COLUMN "country_code" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "photographer_websites" ALTER COLUMN "user_id" SET DATA TYPE integer USING "user_id"::integer;--> statement-breakpoint
ALTER TABLE "photographer_websites" ALTER COLUMN "template_id" SET DATA TYPE integer USING "template_id"::integer;--> statement-breakpoint
ALTER TABLE "photographer_websites" ALTER COLUMN "draft_content" SET DATA TYPE jsonb USING "draft_content"::jsonb;--> statement-breakpoint
ALTER TABLE "photographer_websites" ALTER COLUMN "published_content" SET DATA TYPE jsonb USING "published_content"::jsonb;--> statement-breakpoint
ALTER TABLE "photographer_datasets" ALTER COLUMN "countryCode" SET DATA TYPE char(2) USING "countryCode"::char(2);--> statement-breakpoint
ALTER TABLE "photographer_datasets" ALTER COLUMN "categories" SET DATA TYPE jsonb USING "categories"::jsonb;--> statement-breakpoint
ALTER TABLE "photographer_portfolios" ALTER COLUMN "imageUrl" SET DATA TYPE jsonb USING "imageUrl"::jsonb;--> statement-breakpoint
ALTER TABLE "photographer_portfolios" ALTER COLUMN "category" SET DATA TYPE jsonb USING "category"::jsonb;--> statement-breakpoint
ALTER TABLE "photographer_profiles" ALTER COLUMN "hourly_rate_minor" SET DATA TYPE bigint USING "hourly_rate_minor"::bigint;--> statement-breakpoint
ALTER TABLE "photographer_profiles" ALTER COLUMN "specialties" SET DATA TYPE jsonb USING "specialties"::jsonb;--> statement-breakpoint
ALTER TABLE "photographer_profiles" ALTER COLUMN "portfolio_image_url" SET DATA TYPE jsonb USING "portfolio_image_url"::jsonb;--> statement-breakpoint
ALTER TABLE "website_events" ALTER COLUMN "website_id" SET DATA TYPE integer USING "website_id"::integer;--> statement-breakpoint
ALTER TABLE "website_versions" ALTER COLUMN "website_id" SET DATA TYPE integer USING "website_id"::integer;--> statement-breakpoint
ALTER TABLE "website_versions" ALTER COLUMN "template_id" SET DATA TYPE integer USING "template_id"::integer;--> statement-breakpoint
ALTER TABLE "website_versions" ALTER COLUMN "content" SET DATA TYPE jsonb USING "content"::jsonb;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_service_location_id_photographer_locations_id_fkey" FOREIGN KEY ("service_location_id") REFERENCES "photographer_locations"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_currency_code_currencies_code_fkey" FOREIGN KEY ("currency_code") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "countries" ADD CONSTRAINT "countries_currency_code_currencies_code_fkey" FOREIGN KEY ("currency_code") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_jobId_jobpost_id_fkey" FOREIGN KEY ("jobId") REFERENCES "jobpost"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_photographerId_photographer_profiles_id_fkey" FOREIGN KEY ("photographerId") REFERENCES "photographer_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_currency_code_currencies_code_fkey" FOREIGN KEY ("currency_code") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "jobpost" ADD CONSTRAINT "jobpost_clientId_users_id_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "jobpost" ADD CONSTRAINT "jobpost_currency_code_currencies_code_fkey" FOREIGN KEY ("currency_code") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "photographer_websites" ADD CONSTRAINT "photographer_websites_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "photographer_websites" ADD CONSTRAINT "photographer_websites_template_id_website_templates_id_fkey" FOREIGN KEY ("template_id") REFERENCES "website_templates"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "photographer_datasets" ADD CONSTRAINT "photographer_datasets_countryCode_countries_code_fkey" FOREIGN KEY ("countryCode") REFERENCES "countries"("code");--> statement-breakpoint
ALTER TABLE "photographer_profiles" ADD CONSTRAINT "photographer_profiles_currency_code_currencies_code_fkey" FOREIGN KEY ("currency_code") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "portfolio" ADD CONSTRAINT "portfolio_photographer_id_photographer_profiles_id_fkey" FOREIGN KEY ("photographer_id") REFERENCES "photographer_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_country_code_countries_code_fkey" FOREIGN KEY ("country_code") REFERENCES "countries"("code");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_preferred_currency_currencies_code_fkey" FOREIGN KEY ("preferred_currency") REFERENCES "currencies"("code");--> statement-breakpoint
ALTER TABLE "website_events" ADD CONSTRAINT "website_events_website_id_photographer_websites_id_fkey" FOREIGN KEY ("website_id") REFERENCES "photographer_websites"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "website_versions" ADD CONSTRAINT "website_versions_website_id_photographer_websites_id_fkey" FOREIGN KEY ("website_id") REFERENCES "photographer_websites"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "website_versions" ADD CONSTRAINT "website_versions_template_id_website_templates_id_fkey" FOREIGN KEY ("template_id") REFERENCES "website_templates"("id") ON DELETE RESTRICT;