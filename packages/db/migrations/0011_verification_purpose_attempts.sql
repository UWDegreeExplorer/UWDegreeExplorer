ALTER TABLE "email_verifications" ADD COLUMN IF NOT EXISTS "purpose" text DEFAULT 'generic' NOT NULL;
ALTER TABLE "email_verifications" ADD COLUMN IF NOT EXISTS "failed_attempts" integer DEFAULT 0 NOT NULL;
