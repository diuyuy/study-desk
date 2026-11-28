CREATE TYPE "todo_state" AS ENUM('TODO', 'PROGRESS', 'COMPLETE');--> statement-breakpoint
CREATE TABLE "folders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"parent_folder_id" uuid,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"folder_id" uuid,
	"title" text NOT NULL,
	"content" jsonb NOT NULL,
	"in_basket" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_reviewed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "todos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"state" "todo_state" DEFAULT 'TODO'::"todo_state" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"position" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "words" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"term" text NOT NULL,
	"pronunciation" text,
	"meaning" text NOT NULL,
	"note" jsonb,
	"tags" text[],
	"in_basket" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_reviewed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "folders_user_id_parent_folder_id_idx" ON "folders" ("user_id","parent_folder_id");--> statement-breakpoint
CREATE INDEX "folders_user_id_parent_folder_id_name_idx" ON "folders" ("user_id","parent_folder_id","name");--> statement-breakpoint
CREATE INDEX "notes_user_id_folder_id_idx" ON "notes" ("user_id","folder_id");--> statement-breakpoint
CREATE INDEX "notes_user_id_title_idx" ON "notes" USING gin ("user_id","title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "notes_user_id_created_at_idx" ON "notes" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notes_user_id_updated_at_idx" ON "notes" ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "notes_user_id_in_basket_idx" ON "notes" ("user_id","in_basket");--> statement-breakpoint
CREATE INDEX "todos_user_id_state_position_idx" ON "todos" ("user_id","state","position");--> statement-breakpoint
CREATE INDEX "words_user_id_term_idx" ON "words" ("user_id","term");--> statement-breakpoint
CREATE INDEX "words_user_id_tags_idx" ON "words" USING gin ("user_id","tags");--> statement-breakpoint
CREATE INDEX "words_user_id_created_at_idx" ON "words" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "words_user_id_updated_at_idx" ON "words" ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "words_user_id_in_basket_idx" ON "words" ("user_id","in_basket");--> statement-breakpoint
ALTER TABLE "folders" ADD CONSTRAINT "folders_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "folders" ADD CONSTRAINT "folders_parent_folder_id_folders_id_fkey" FOREIGN KEY ("parent_folder_id") REFERENCES "folders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_folder_id_folders_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "todos" ADD CONSTRAINT "todos_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "words" ADD CONSTRAINT "words_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;