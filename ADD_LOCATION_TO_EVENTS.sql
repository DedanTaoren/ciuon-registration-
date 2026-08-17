-- ============================================================================
-- ADD LOCATION FIELDS TO EVENTS TABLE
-- ============================================================================
-- Run this script in Supabase SQL Editor to add location management to events
-- This will add address and coordinate fields to support Google Maps integration
--
-- Project ID: ohhtrmsnmkdblkjvzyfn
-- ============================================================================

-- Add location columns to events table
ALTER TABLE public.events
ADD COLUMN IF NOT EXISTS street_address text NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'Nairobi',
ADD COLUMN IF NOT EXISTS postal_code text NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'Kenya',
ADD COLUMN IF NOT EXISTS latitude numeric(10, 8),
ADD COLUMN IF NOT EXISTS longitude numeric(11, 8),
ADD COLUMN IF NOT EXISTS google_maps_url text;

-- Create indexes for location queries (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_events_city ON public.events(city);
CREATE INDEX IF NOT EXISTS idx_events_location ON public.events(latitude, longitude);

-- ============================================================================
-- DEFAULT LOCATION: The Confucius Institute Building at University of Nairobi
-- ============================================================================
-- Location: Arboretum Drive (Arboretum Road), Chiromo Campus, Nairobi
-- Address: P.O. Box 30197-00100, Nairobi, Kenya
-- Coordinates: -1.2627, 36.8015

-- If you want to set the default for existing or future events:
-- UPDATE public.events 
-- SET street_address = 'Arboretum Drive (Arboretum Road), Chiromo Campus',
--     city = 'Nairobi',
--     postal_code = '00100',
--     country = 'Kenya',
--     latitude = -1.2627,
--     longitude = 36.8015,
--     google_maps_url = 'https://www.google.com/maps/search/Confucius+Institute+University+of+Nairobi'
-- WHERE street_address = '';

-- ============================================================================
-- ✅ MIGRATION COMPLETE
-- ============================================================================
-- New columns added:
-- - street_address: Venue street address
-- - city: City name
-- - postal_code: Postal/ZIP code
-- - country: Country name
-- - latitude: Geographic latitude for maps
-- - longitude: Geographic longitude for maps
-- - google_maps_url: Direct link to Google Maps
--
-- Features now available:
-- 1. Admin can add location details when creating events
-- 2. Automatic geocoding to get coordinates from address
-- 3. Google Maps embed on public event pages
-- 4. Direct "Open in Google Maps" button for attendees
-- 5. Location preview with interactive maps
-- ============================================================================
