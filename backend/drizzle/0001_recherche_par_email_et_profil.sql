ALTER TABLE "contacts" ADD COLUMN "linkedin_key" text;--> statement-breakpoint
CREATE INDEX "contacts_email_idx" ON "contacts" USING btree ("email");--> statement-breakpoint
CREATE INDEX "contacts_linkedin_key_idx" ON "contacts" USING btree ("linkedin_key");--> statement-breakpoint
UPDATE "contacts" SET "linkedin_key" = substring(lower("linkedin_url") from 'linkedin\.com/(?:in|pub)/[^/?#]+') WHERE "linkedin_url" IS NOT NULL;