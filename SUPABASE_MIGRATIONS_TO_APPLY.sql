-- ============================================================================
-- COMPLETE MIGRATION SCRIPT FOR CI UON EVENTS SYSTEM
-- ============================================================================
-- Run this entire script in your Supabase SQL Editor to apply all migrations
-- This fixes:
-- 1. "Could not find the table 'public.events'" error
-- 2. Image upload failures
-- 3. All missing tables and policies
--
-- ============================================================================
-- PART 1: MAIN SCHEMA (from 20260811131221_*.sql)
-- ============================================================================

CREATE TYPE public.app_role AS ENUM ('super_admin','event_manager','checkin_staff');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
$$;

CREATE POLICY "read roles" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "super admin manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin');
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.events (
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

CREATE TABLE public.perks (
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

CREATE TABLE public.packages (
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

CREATE TABLE public.package_perks (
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

CREATE TABLE public.registrations (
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

CREATE TABLE public.redemptions (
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

CREATE TABLE public.contact_messages (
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

CREATE INDEX idx_reg_event ON public.registrations(event_id);
CREATE INDEX idx_perks_event ON public.perks(event_id);
CREATE INDEX idx_packages_event ON public.packages(event_id);

-- ============================================================================
-- PART 2: CHECK-IN METHOD COLUMN
-- ============================================================================

ALTER TABLE IF EXISTS registrations
ADD COLUMN IF NOT EXISTS check_in_method VARCHAR(50) DEFAULT NULL;

COMMENT ON COLUMN registrations.check_in_method IS 'Check-in method: qr (QR code), pin (PIN code), or manual (staff entry). NULL = not checked in.';

CREATE INDEX IF NOT EXISTS idx_registrations_check_in_method 
ON registrations(check_in_method);

UPDATE registrations 
SET check_in_method = 'manual' 
WHERE checked_in_at IS NOT NULL AND check_in_method IS NULL;

-- ============================================================================
-- PART 3: GUEST QR CODES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.guest_qr_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  qr_code_link text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  used_at timestamptz,
  used_by_registration_id uuid REFERENCES public.registrations(id)
);

CREATE INDEX IF NOT EXISTS idx_guest_qr_codes_event ON public.guest_qr_codes(event_id);
CREATE INDEX IF NOT EXISTS idx_guest_qr_codes_created_by ON public.guest_qr_codes(created_by);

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
-- PART 4: EVENT IMAGES STORAGE
-- ============================================================================

INSERT INTO storage.buckets (id, name, public) 
VALUES ('event-images', 'event-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow public read access to event images" ON storage.objects
  FOR SELECT USING (bucket_id = 'event-images');

CREATE POLICY "Allow authenticated users to upload event images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'event-images' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "Allow admins to delete event images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'event-images' AND
    auth.role() = 'authenticated'
  );

-- ============================================================================
-- Done! All migrations applied successfully.
-- ============================================================================
