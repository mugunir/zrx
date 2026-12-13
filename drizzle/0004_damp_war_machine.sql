CREATE TYPE "public"."gtt_status" AS ENUM('active', 'triggered', 'cancelled', 'expired', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."trigger_direction" AS ENUM('above', 'below');--> statement-breakpoint
CREATE TABLE "gtt_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"instrument_id" uuid NOT NULL,
	"side" "order_side" NOT NULL,
	"order_type" "order_type" NOT NULL,
	"qty" numeric(20, 4) NOT NULL,
	"limit_price" numeric(20, 4),
	"trigger_price" numeric(20, 4) NOT NULL,
	"trigger_direction" "trigger_direction" NOT NULL,
	"status" "gtt_status" DEFAULT 'active' NOT NULL,
	"expires_at" timestamp with time zone,
	"triggered_at" timestamp with time zone,
	"order_id" uuid,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gtt_orders" ADD CONSTRAINT "gtt_orders_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gtt_orders" ADD CONSTRAINT "gtt_orders_instrument_id_instruments_id_fk" FOREIGN KEY ("instrument_id") REFERENCES "public"."instruments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gtt_orders" ADD CONSTRAINT "gtt_orders_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gtt_account_status_idx" ON "gtt_orders" USING btree ("account_id","status");