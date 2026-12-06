CREATE TYPE "review_grade" AS ENUM('AGAIN', 'HARD', 'GOOD', 'EASY');--> statement-breakpoint
CREATE TABLE "word_review_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"word_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"grade" "review_grade" NOT NULL,
	"ease_factor_before" real NOT NULL,
	"ease_factor_after" real NOT NULL,
	"interval_days_before" real NOT NULL,
	"interval_days_after" real NOT NULL,
	"elapsed_days" real,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "word_review_states" (
	"word_id" uuid PRIMARY KEY,
	"user_id" text NOT NULL,
	"ease_factor" real DEFAULT 2.5 NOT NULL,
	"interval_days" real DEFAULT 0 NOT NULL,
	"repetitions" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"review_count" integer DEFAULT 0 NOT NULL,
	"last_grade" "review_grade",
	"last_reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- 데이터 이전: 복습 이력이 있는 단어만 상태 행을 만든다. 이전 이력은 알 수 없으므로
-- interval 1일, repetitions 0 으로 시작해 오래 안 본 단어일수록 우선순위가 높아지게 한다.
INSERT INTO "word_review_states" ("word_id", "user_id", "interval_days", "review_count", "last_reviewed_at")
SELECT "id", "user_id", 1, 1, "last_reviewed_at"
FROM "words"
WHERE "last_reviewed_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "words" DROP COLUMN "last_reviewed_at";--> statement-breakpoint
CREATE INDEX "word_review_logs_user_id_reviewed_at_idx" ON "word_review_logs" ("user_id","reviewed_at");--> statement-breakpoint
CREATE INDEX "word_review_logs_word_id_reviewed_at_idx" ON "word_review_logs" ("word_id","reviewed_at");--> statement-breakpoint
CREATE INDEX "word_review_states_user_id_last_reviewed_at_idx" ON "word_review_states" ("user_id","last_reviewed_at");--> statement-breakpoint
ALTER TABLE "word_review_logs" ADD CONSTRAINT "word_review_logs_word_id_words_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "word_review_logs" ADD CONSTRAINT "word_review_logs_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "word_review_states" ADD CONSTRAINT "word_review_states_word_id_words_id_fkey" FOREIGN KEY ("word_id") REFERENCES "words"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "word_review_states" ADD CONSTRAINT "word_review_states_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;