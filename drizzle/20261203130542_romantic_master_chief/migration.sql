CREATE TYPE "booking_status" AS ENUM('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'refunded');--> statement-breakpoint
CREATE TYPE "event_type" AS ENUM('page_view', 'portfolio_view', 'booking_click', 'contact_click');--> statement-breakpoint
CREATE TYPE "job_application_status" AS ENUM('pending', 'accepted', 'rejected');--> statement-breakpoint
CREATE TYPE "job_post_status" AS ENUM('open', 'filled', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "user_role" AS ENUM('client', 'photographer');--> statement-breakpoint
CREATE TYPE "template_status" AS ENUM('draft', 'published', 'unpublished', 'suspended');--> statement-breakpoint
ALTER TABLE "job_applications" RENAME COLUMN "booking_status" TO "job_application_status";--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "status" SET DATA TYPE "booking_status" USING "status"::"booking_status";--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "status" SET DEFAULT 'pending'::"booking_status";--> statement-breakpoint
ALTER TABLE "job_applications" ALTER COLUMN "job_application_status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "job_applications" ALTER COLUMN "job_application_status" SET DATA TYPE "job_application_status" USING "job_application_status"::"job_application_status";--> statement-breakpoint
ALTER TABLE "job_applications" ALTER COLUMN "job_application_status" SET DEFAULT 'pending'::"job_application_status";--> statement-breakpoint
ALTER TABLE "jobpost" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "jobpost" ALTER COLUMN "status" SET DATA TYPE "job_post_status" USING "status"::"job_post_status";--> statement-breakpoint
ALTER TABLE "jobpost" ALTER COLUMN "status" SET DEFAULT 'open'::"job_post_status";