-- Add support for online and hybrid events with attendance modes
-- This migration adds columns to the events table for online event configuration

-- 1. Add online event columns to events table
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS is_online boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS meeting_link text,
ADD COLUMN IF NOT EXISTS meeting_platform text DEFAULT 'zoom' CHECK (meeting_platform IN ('zoom', 'teams', 'google-meet', 'other'));

-- 2. Add attendance_mode to registrations table to track how attendee registered (onsite, online, or hybrid)
ALTER TABLE public.registrations
ADD COLUMN IF NOT EXISTS attendance_mode text DEFAULT 'onsite' CHECK (attendance_mode IN ('onsite', 'online', 'hybrid'));

-- 3. Create registrations_email_log table to track sent confirmation emails
CREATE TABLE IF NOT EXISTS public.registrations_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  email_type text NOT NULL CHECK (email_type IN ('confirmation', 'ticket', 'reminder')),
  email_address text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(registration_id, email_type)
);

-- 4. Enable RLS and permissions on email_log table
GRANT SELECT, INSERT, UPDATE, DELETE ON public.registrations_email_log TO authenticated;
GRANT ALL ON public.registrations_email_log TO service_role;
ALTER TABLE public.registrations_email_log ENABLE ROW LEVEL SECURITY;

-- 5. Add performance indexes
CREATE INDEX IF NOT EXISTS idx_events_is_online ON public.events(is_online);
CREATE INDEX IF NOT EXISTS idx_registrations_attendance_mode ON public.registrations(attendance_mode);
CREATE INDEX IF NOT EXISTS idx_email_log_registration_id ON public.registrations_email_log(registration_id);
CREATE INDEX IF NOT EXISTS idx_email_log_email_type ON public.registrations_email_log(email_type);
