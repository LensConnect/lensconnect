CREATE TABLE "booking" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "booking_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"clientId" integer NOT NULL,
	"photographerId" integer NOT NULL,
	"startDate" date NOT NULL,
	"startTime" time NOT NULL,
	"durationHours" integer NOT NULL,
	"location" varchar(255) NOT NULL,
	"type" varchar(255) NOT NULL,
	"booking_status" "booking_status" DEFAULT 'pending'::"booking_status" NOT NULL,
	"messages" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"totalPrice" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chatmessage" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "chatmessage_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"senderId" integer NOT NULL,
	"recipientId" integer NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"is_read" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "countries" (
	"code" char(2) PRIMARY KEY,
	"name" varchar(100) NOT NULL,
	"currency_code" char(3) NOT NULL,
	"locale" varchar(20) NOT NULL,
	"timezone" varchar(100) NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currency" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "currency_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1)
);
--> statement-breakpoint
CREATE TABLE "job_applications" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "job_applications_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"jobId" integer NOT NULL,
	"photographerId" integer NOT NULL,
	"message" varchar(255) NOT NULL,
	"bidAmount" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"booking_status" "booking_status" DEFAULT 'pending'::"booking_status" NOT NULL,
	"isRead" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "jobpost" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "jobpost_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"clientId" integer NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" varchar(1000) NOT NULL,
	"location" varchar(255) NOT NULL,
	"category" varchar(255) NOT NULL,
	"date" date NOT NULL,
	"duration_hours" integer NOT NULL,
	"status" "status" DEFAULT 'open'::"status" NOT NULL,
	"totalPrice" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photographer_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"photographer_id" integer NOT NULL,
	"country_code" char(2) NOT NULL,
	"city" varchar(120) NOT NULL,
	"region" varchar(120),
	"postal_code" varchar(30),
	"address" text,
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photographer_websites" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photographer_websites_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" varchar(36) NOT NULL UNIQUE,
	"template_id" varchar(36) NOT NULL,
	"slug" varchar(100) NOT NULL UNIQUE,
	"template_status" "template_status" DEFAULT 'draft'::"template_status" NOT NULL,
	"draft_content" json NOT NULL,
	"published_content" json,
	"draft_revision" integer DEFAULT 1 NOT NULL,
	"published_revision" integer,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photographer_datasets" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photographer_datasets_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" varchar(255) NOT NULL,
	"city" varchar(255) NOT NULL,
	"state" varchar(255) NOT NULL,
	"countryCode" varchar(255) NOT NULL,
	"reviewsCount" integer NOT NULL,
	"totalScore" integer NOT NULL,
	"categories" json DEFAULT '[]',
	"categoryName" varchar(255) NOT NULL,
	"website" varchar(255) NOT NULL,
	"claimed" integer,
	"phone" varchar(255) NOT NULL,
	"url" varchar(255) NOT NULL,
	"street" varchar(255) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photographer_portfolios" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photographer_portfolios_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"photographerId" integer NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" varchar(1000) NOT NULL,
	"imageUrl" json DEFAULT '[]',
	"category" json DEFAULT '[]',
	"location" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "photographer_profiles" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photographer_profiles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"userId" integer NOT NULL,
	"phoneNumber" varchar(20),
	"bio" varchar(400),
	"fullname" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"role" "user_role" DEFAULT 'photographer'::"user_role" NOT NULL,
	"location" varchar(255),
	"experience" integer NOT NULL,
	"hourlyRate" integer NOT NULL,
	"specialties" json DEFAULT '[]',
	"availability" boolean NOT NULL,
	"portfolio_image_url" json DEFAULT '[]',
	"profile_image_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "portfolio_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"photographer_id" integer NOT NULL,
	"title" varchar(255),
	"description" varchar(300),
	"image_url" varchar(255)
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"userId" integer NOT NULL,
	"phoneNumber" varchar(20),
	"imageUrl" varchar(500),
	"bio" varchar(400),
	"website" varchar(255),
	"location" varchar(255),
	"profile_image_url" varchar(255),
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "studio_auth_codes" (
	"id" varchar(36) PRIMARY KEY,
	"user_id" integer NOT NULL,
	"code_hash" char(64) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"fullname" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL UNIQUE,
	"role" "user_role" DEFAULT 'client'::"user_role" NOT NULL,
	"password_hash" varchar(255),
	"profile_image_url" varchar(255),
	"phoneNumber" varchar(20),
	"bio" varchar(400),
	"location" varchar(255),
	"website" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "website_events" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "website_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"website_id" varchar(36) NOT NULL,
	"event_type" "event_type" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "website_templates" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "website_templates_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" varchar(50) NOT NULL UNIQUE,
	"name" varchar(100) NOT NULL,
	"description" varchar(500),
	"preview_image" varchar(500),
	"version" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "website_versions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "website_versions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"website_id" varchar(36) NOT NULL,
	"revision" integer NOT NULL,
	"template_id" varchar(36) NOT NULL,
	"content" json NOT NULL,
	"published_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "photographer_location_country_city_idx" ON "photographer_locations" ("country_code","city");--> statement-breakpoint
CREATE INDEX "idx_studio_auth_user" ON "studio_auth_codes" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email");--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_clientId_users_id_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_photographerId_photographer_profiles_id_fkey" FOREIGN KEY ("photographerId") REFERENCES "photographer_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chatmessage" ADD CONSTRAINT "chatmessage_senderId_users_id_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chatmessage" ADD CONSTRAINT "chatmessage_recipientId_users_id_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "photographer_locations" ADD CONSTRAINT "photographer_locations_441Jz7WFVSll_fkey" FOREIGN KEY ("photographer_id") REFERENCES "photographer_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "photographer_locations" ADD CONSTRAINT "photographer_locations_country_code_countries_code_fkey" FOREIGN KEY ("country_code") REFERENCES "countries"("code");--> statement-breakpoint
ALTER TABLE "photographer_datasets" ADD CONSTRAINT "photographer_datasets_claimed_users_id_fkey" FOREIGN KEY ("claimed") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "photographer_portfolios" ADD CONSTRAINT "photographer_portfolios_ewOf87G5nImp_fkey" FOREIGN KEY ("photographerId") REFERENCES "photographer_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "photographer_profiles" ADD CONSTRAINT "photographer_profiles_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "studio_auth_codes" ADD CONSTRAINT "studio_auth_codes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;