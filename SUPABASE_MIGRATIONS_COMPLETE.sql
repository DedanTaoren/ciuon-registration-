-- ============================================================================
-- MIGRATION SCRIPT FOR CI UON EVENTS SYSTEM (FIXED)
-- ============================================================================
-- This script creates only the MISSING tables (profiles & user_roles already exist)
-- Run this in Supabase SQL Editor
--
-- ============================================================================
-- CREATE MISSING TABLES (events, packages, perks, registrations, etc)
-- ============================================================================

-- Ensure app_role type exists (safe if already exists)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('super_admin','event_manager','checkin_staff');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- Create helper functions (if they don't exist)
DO $$ BEGIN
  CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
  RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
  $$;
EXCEPTION WHEN OTHERS THEN null;
END $$;

DO $$ BEGIN
  CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
  RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
  $$;
EXCEPTION WHEN OTHERS THEN null;
END $$;

-- Create events table
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  cover_image_url text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read published events" ON public.events FOR SELECT TO anon USING (is_published);
CREATE POLICY "staff read events" ON public.events FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage events" ON public.events FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

-- Create perks table
CREATE TABLE IF NOT EXISTS public.perks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.perks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.perks TO authenticated;
GRANT ALL ON public.perks TO service_role;
ALTER TABLE public.perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read perks" ON public.perks FOR SELECT TO anon USING (true);
CREATE POLICY "staff read perks" ON public.perks FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage perks" ON public.perks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

-- Create packages table
CREATE TABLE IF NOT EXISTS public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.packages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.packages TO authenticated;
GRANT ALL ON public.packages TO service_role;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read packages" ON public.packages FOR SELECT TO anon USING (true);
CREATE POLICY "staff read packages" ON public.packages FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage packages" ON public.packages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

-- Create package_perks table
CREATE TABLE IF NOT EXISTS public.package_perks (
  package_id uuid NOT NULL REFERENCES public.packages(id) ON DELETE CASCADE,
  perk_id uuid NOT NULL REFERENCES public.perks(id) ON DELETE CASCADE,
  PRIMARY KEY (package_id, perk_id)
);
GRANT SELECT ON public.package_perks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.package_perks TO authenticated;
GRANT ALL ON public.package_perks TO service_role;
ALTER TABLE public.package_perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read package_perks" ON public.package_perks FOR SELECT TO anon USING (true);
CREATE POLICY "staff read package_perks" ON public.package_perks FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage package_perks" ON public.package_perks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

-- Create registrations table
CREATE TABLE IF NOT EXISTS public.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  package_id uuid REFERENCES public.packages(id) ON DELETE SET NULL,
  reg_code text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT '',
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  institution text NOT NULL DEFAULT '',
  specialization text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'student',
  attendance_mode text NOT NULL DEFAULT 'onsite',
  check_in_method VARCHAR(50) DEFAULT NULL,
  checked_in_at timestamptz,
  checked_in_by uuid,
  checkin_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.registrations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.registrations TO authenticated;
GRANT ALL ON public.registrations TO service_role;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public can register" ON public.registrations FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "staff read registrations" ON public.registrations FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff update registrations" ON public.registrations FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "managers delete registrations" ON public.registrations FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));
CREATE POLICY "public view ticket by code" ON public.registrations 
FOR SELECT TO anon, authenticated
USING (TRUE);

-- Create redemptions table
CREATE TABLE IF NOT EXISTS public.redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  perk_id uuid NOT NULL REFERENCES public.perks(id) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  redeemed_by uuid,
  UNIQUE (registration_id, perk_id)
);
GRANT SELECT, INSERT, DELETE ON public.redemptions TO authenticated;
GRANT ALL ON public.redemptions TO service_role;
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read redemptions" ON public.redemptions FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff insert redemptions" ON public.redemptions FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "managers reset redemptions" ON public.redemptions FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

-- Create contact_messages table
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.contact_messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public can send message" ON public.contact_messages FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "staff read messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff update messages" ON public.contact_messages FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "managers delete messages" ON public.contact_messages FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

-- Create guest_qr_codes table
CREATE TABLE IF NOT EXISTS public.guest_qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  qr_code_link text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  used_at timestamptz,
  used_by_registration_id uuid REFERENCES public.registrations(id)
);
GRANT SELECT ON public.guest_qr_codes TO authenticated;
GRANT INSERT, SELECT ON public.guest_qr_codes TO authenticated;
GRANT ALL ON public.guest_qr_codes TO service_role;
ALTER TABLE public.guest_qr_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users can view qr codes they created" ON public.guest_qr_codes FOR SELECT TO authenticated 
  USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));
CREATE POLICY "admins can manage qr codes" ON public.guest_qr_codes FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));

-- ============================================================================
-- CREATE INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_reg_event ON public.registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_perks_event ON public.perks(event_id);
CREATE INDEX IF NOT EXISTS idx_packages_event ON public.packages(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_check_in_method ON public.registrations(check_in_method);
CREATE INDEX IF NOT EXISTS idx_guest_qr_codes_event ON public.guest_qr_codes(event_id);
CREATE INDEX IF NOT EXISTS idx_guest_qr_codes_created_by ON public.guest_qr_codes(created_by);

-- ============================================================================
-- CREATE EVENT IMAGES STORAGE BUCKET & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public) 
VALUES ('event-images', 'event-images', true)
ON CONFLICT (id) DO NOTHING;

-- Try to create storage policies (they may already exist)
DO $$ BEGIN
  CREATE POLICY "Allow public read access to event images" ON storage.objects
    FOR SELECT USING (bucket_id = 'event-images');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Allow authenticated users to upload event images" ON storage.objects
    FOR INSERT WITH CHECK (
      bucket_id = 'event-images' AND
      auth.role() = 'authenticated'
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Allow admins to delete event images" ON storage.objects
    FOR DELETE USING (
      bucket_id = 'event-images' AND
      auth.role() = 'authenticated'
    );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- DONE - All missing tables and policies created!
-- ============================================================================
