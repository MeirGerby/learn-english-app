CREATE TABLE "word_marks" (
	"user_id" uuid NOT NULL,
	"category" text NOT NULL,
	"marks" jsonb NOT NULL,
	CONSTRAINT "word_marks_user_id_category_pk" PRIMARY KEY("user_id","category")
);
--> statement-breakpoint
ALTER TABLE "word_marks" ADD CONSTRAINT "word_marks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;