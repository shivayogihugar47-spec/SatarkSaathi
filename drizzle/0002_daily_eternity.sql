CREATE TABLE "identifier_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" "identifier_kind" NOT NULL,
	"value_normalized" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "identifier_reports" ADD CONSTRAINT "identifier_reports_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "identifier_reports_user_kind_val_uidx" ON "identifier_reports" USING btree ("user_id","kind","value_normalized");