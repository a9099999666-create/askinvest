DO $$ BEGIN
  ALTER TYPE "lead_stage" ADD VALUE IF NOT EXISTS 'waiting_client';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE "lead_stage" ADD VALUE IF NOT EXISTS 'closed';
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "lead_event_kind" AS ENUM ('stage', 'mode', 'assign', 'note', 'notify');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "lead_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "lead_id" uuid NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE,
  "thread_id" uuid REFERENCES "threads"("id") ON DELETE SET NULL,
  "kind" "lead_event_kind" NOT NULL,
  "from_value" varchar(120),
  "to_value" varchar(120),
  "actor_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "actor_telegram_id" varchar(64),
  "note" text DEFAULT '',
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "lead_events_lead_idx" ON "lead_events" ("lead_id");
CREATE INDEX IF NOT EXISTS "lead_events_created_idx" ON "lead_events" ("created_at");

CREATE TABLE IF NOT EXISTS "operator_sessions" (
  "telegram_user_id" varchar(64) PRIMARY KEY NOT NULL,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "active_thread_id" uuid REFERENCES "threads"("id") ON DELETE SET NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE "site_settings"
  ADD COLUMN IF NOT EXISTS "ai_enabled" boolean NOT NULL DEFAULT true;
