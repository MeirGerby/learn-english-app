CREATE TABLE "activity_days" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"last_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_days_user_id_day_pk" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
ALTER TABLE "activity_days" ADD CONSTRAINT "activity_days_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Backfill the days that are already dated, so existing students keep their
-- last practice date. Safe to run again: it keeps the later time per day.
INSERT INTO "activity_days" ("user_id", "day", "last_at")
SELECT "user_id", ("at" AT TIME ZONE 'Asia/Jerusalem')::date, max("at")
FROM (
	SELECT "user_id", "completed_at" AS "at" FROM "practice_sessions"
	UNION ALL
	SELECT "user_id", "last_seen_at" FROM "user_word_progress"
	UNION ALL
	SELECT "user_id", "completed_at" FROM "lesson_progress"
) AS "dated"
GROUP BY 1, 2
ON CONFLICT ("user_id", "day")
DO UPDATE SET "last_at" = GREATEST("activity_days"."last_at", EXCLUDED."last_at");
