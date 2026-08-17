-- Add support for online events and email configuration
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS is_online boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS meeting_link text,
ADD COLUMN IF NOT EXISTS meeting_platform text DEFAULT 'zoom' CHECK (meeting_platform IN ('zoom', 'teams', 'google-meet', 'other'));

-- Create registrations_email_log table to track sent emails
CREATE TABLE IF NOT EXISTS public.registrations_email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  email_type text NOT NULL CHECK (email_type IN ('confirmation', 'ticket', 'reminder')),
  email_address text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(registration_id, email_type)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.registrations_email_log TO authenticated;
GRANT ALL ON public.registrations_email_log TO service_role;
ALTER TABLE public.registrations_email_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff manage email logs" ON public.registrations_email_log
  FOR ALL TO authenticated
  USING (public.is_staff(auth.uid()))
  WITH CHECK (public.is_staff(auth.uid()));
