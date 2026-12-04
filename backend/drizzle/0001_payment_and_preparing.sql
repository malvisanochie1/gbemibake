ALTER TYPE "public"."order_status" RENAME VALUE 'baking' TO 'preparing';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_reported_at" timestamp with time zone;
