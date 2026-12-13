ALTER TABLE "courses" ADD COLUMN "coming_soon" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "courses_published_at_idx" ON "courses" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "courses_search_idx" ON "courses" USING gin (to_tsvector('french', "title" || ' ' || "summary"));