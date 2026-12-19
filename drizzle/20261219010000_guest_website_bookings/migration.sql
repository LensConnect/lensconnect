ALTER TABLE "booking" ALTER COLUMN "clientId" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "client_name" varchar(255);
--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "client_email" varchar(255);
--> statement-breakpoint
ALTER TABLE "booking" ADD COLUMN "client_phone" varchar(20);
--> statement-breakpoint
UPDATE "booking" AS b
SET
  "client_name" = u."fullname",
  "client_email" = u."email",
  "client_phone" = COALESCE(u."phoneNumber", '')
FROM "users" AS u
WHERE b."clientId" = u."id";
--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "client_name" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "client_email" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "booking" ALTER COLUMN "client_phone" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "booking" DROP CONSTRAINT "booking_clientId_users_id_fkey";
--> statement-breakpoint
ALTER TABLE "booking"
  ADD CONSTRAINT "booking_clientId_users_id_fkey"
  FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE SET NULL;
