CREATE TABLE "letter_units" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "letter" text NOT NULL,
  "title" text NOT NULL,
  "story" text NOT NULL,
  "word" text NOT NULL,
  "translation" text NOT NULL,
  "practice_prompt" text NOT NULL,
  "image_url" text,
  "audio_url" text,
  "published" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "letter_units_letter_unique" UNIQUE("letter")
);
