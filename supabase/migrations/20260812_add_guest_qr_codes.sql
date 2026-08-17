-- Create guest_qr_codes table to track generated QR codes
CREATE TABLE public.guest_qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  qr_code_link text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  used_at timestamptz,
  used_by_registration_id uuid REFERENCES public.registrations(id)
);

CREATE INDEX idx_guest_qr_codes_event ON public.guest_qr_codes(event_id);
CREATE INDEX idx_guest_qr_codes_created_by ON public.guest_qr_codes(created_by);

GRANT SELECT ON public.guest_qr_codes TO authenticated;
GRANT INSERT, SELECT ON public.guest_qr_codes TO authenticated;
GRANT ALL ON public.guest_qr_codes TO service_role;

ALTER TABLE public.guest_qr_codes ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view QR codes they created
CREATE POLICY "users can view qr codes they created" ON public.guest_qr_codes FOR SELECT TO authenticated 
  USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));

-- Allow admins to manage QR codes
CREATE POLICY "admins can manage qr codes" ON public.guest_qr_codes FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));
