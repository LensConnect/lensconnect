ALTER TABLE "booking" ADD COLUMN "client_name" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "client_email" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "client_phone" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "clientId" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "booking" DROP CONSTRAINT "booking_clientId_users_id_fkey", ADD CONSTRAINT "booking_clientId_users_id_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE SET NULL;