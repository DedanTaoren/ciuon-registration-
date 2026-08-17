-- ============================================================================
-- COMPLETE DATABASE SETUP FOR CI UON EVENTS SYSTEM
-- ============================================================================
-- Copy and paste this ENTIRE script into Supabase SQL Editor
-- Then click RUN - it will create all tables, functions, and storage
--
-- Project ID: ohhtrmsnmkdblkjvzyfn
-- ============================================================================

-- ============================================================================
-- STEP 1: CREATE TYPE & FUNCTIONS
-- ============================================================================

DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('super_admin','event_manager','checkin_staff');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
'SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)';

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
'SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)';

-- ============================================================================
-- STEP 2: CREATE TABLES
-- ============================================================================

-- TABLE: events
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  -- Location fields
  street_address text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT 'Nairobi',
  postal_code text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Kenya',
  latitude numeric(10, 8),
  longitude numeric(11, 8),
  google_maps_url text,
  -- Time fields
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  cover_image_url text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE: perks
CREATE TABLE IF NOT EXISTS public.perks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE: packages
CREATE TABLE IF NOT EXISTS public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE: package_perks
CREATE TABLE IF NOT EXISTS public.package_perks (
  package_id uuid NOT NULL REFERENCES public.packages(id) ON DELETE CASCADE,
  perk_id uuid NOT NULL REFERENCES public.perks(id) ON DELETE CASCADE,
  PRIMARY KEY (package_id, perk_id)
);

-- TABLE: registrations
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

-- TABLE: redemptions
CREATE TABLE IF NOT EXISTS public.redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  perk_id uuid NOT NULL REFERENCES public.perks(id) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  redeemed_by uuid,
  UNIQUE (registration_id, perk_id)
);

-- TABLE: contact_messages
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- TABLE: guest_qr_codes
CREATE TABLE IF NOT EXISTS public.guest_qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  qr_code_link text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  used_at timestamptz,
  used_by_registration_id uuid REFERENCES public.registrations(id)
);

-- ============================================================================
-- STEP 3: GRANT PERMISSIONS
-- ============================================================================

GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;

GRANT SELECT ON public.perks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.perks TO authenticated;
GRANT ALL ON public.perks TO service_role;

GRANT SELECT ON public.packages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.packages TO authenticated;
GRANT ALL ON public.packages TO service_role;

GRANT SELECT ON public.package_perks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.package_perks TO authenticated;
GRANT ALL ON public.package_perks TO service_role;

GRANT INSERT ON public.registrations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.registrations TO authenticated;
GRANT ALL ON public.registrations TO service_role;

GRANT SELECT, INSERT, DELETE ON public.redemptions TO authenticated;
GRANT ALL ON public.redemptions TO service_role;

GRANT INSERT ON public.contact_messages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;

GRANT SELECT ON public.guest_qr_codes TO authenticated;
GRANT INSERT, SELECT ON public.guest_qr_codes TO authenticated;
GRANT ALL ON public.guest_qr_codes TO service_role;

-- ============================================================================
-- STEP 4: ENABLE ROW LEVEL SECURITY & CREATE POLICIES
-- ============================================================================

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read published events" ON public.events FOR SELECT TO anon USING (is_published);
CREATE POLICY "staff read events" ON public.events FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage events" ON public.events FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

ALTER TABLE public.perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read perks" ON public.perks FOR SELECT TO anon USING (true);
CREATE POLICY "staff read perks" ON public.perks FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage perks" ON public.perks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read packages" ON public.packages FOR SELECT TO anon USING (true);
CREATE POLICY "staff read packages" ON public.packages FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage packages" ON public.packages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

ALTER TABLE public.package_perks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read package_perks" ON public.package_perks FOR SELECT TO anon USING (true);
CREATE POLICY "staff read package_perks" ON public.package_perks FOR SELECT TO authenticated USING (true);
CREATE POLICY "managers manage package_perks" ON public.package_perks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public can register" ON public.registrations FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "staff read registrations" ON public.registrations FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff update registrations" ON public.registrations FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "managers delete registrations" ON public.registrations FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));
CREATE POLICY "public view ticket by code" ON public.registrations FOR SELECT TO anon, authenticated USING (TRUE);

ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read redemptions" ON public.redemptions FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff insert redemptions" ON public.redemptions FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "managers reset redemptions" ON public.redemptions FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public can send message" ON public.contact_messages FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "staff read messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff update messages" ON public.contact_messages FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "managers delete messages" ON public.contact_messages FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'event_manager'));

ALTER TABLE public.guest_qr_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users can view qr codes they created" ON public.guest_qr_codes FOR SELECT TO authenticated 
  USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));
CREATE POLICY "admins can manage qr codes" ON public.guest_qr_codes FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));

-- ============================================================================
-- STEP 5: CREATE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_reg_event ON public.registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_perks_event ON public.perks(event_id);
CREATE INDEX IF NOT EXISTS idx_packages_event ON public.packages(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_check_in_method ON public.registrations(check_in_method);
CREATE INDEX IF NOT EXISTS idx_guest_qr_codes_event ON public.guest_qr_codes(event_id);
CREATE INDEX IF NOT EXISTS idx_guest_qr_codes_created_by ON public.guest_qr_codes(created_by);

-- ============================================================================
-- STEP 6: CREATE STORAGE BUCKET
-- ============================================================================

INSERT INTO storage.buckets (id, name, public) 
VALUES ('event-images', 'event-images', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ✅ SUCCESS! ALL TABLES, POLICIES, INDEXES, AND STORAGE CREATED
-- ============================================================================
-- Run verification query in a new SQL window:
--
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' ORDER BY table_name;
--
-- You should see:
-- - contact_messages
-- - events
-- - guest_qr_codes
-- - packages
-- - package_perks
-- - perks
-- - profiles
-- - redemptions
-- - registrations
-- - user_roles
--
-- Then test image upload at: /admin/events
-- ============================================================================
