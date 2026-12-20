ALTER TYPE "public"."order_type" ADD VALUE 'sl';--> statement-breakpoint
ALTER TYPE "public"."order_type" ADD VALUE 'sl_m';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "trigger_price" numeric(20, 4);