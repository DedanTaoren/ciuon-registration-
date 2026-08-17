# Location Management & Google Maps Integration Guide

## Overview

Your CI UoN Events System now includes complete location management with integrated Google Maps. Attendees can see where events are happening and find directions easily.

## Features Added

### 1. **Admin Event Creation**
- Add street address, city, postal code, and country when creating events
- Automatic address geocoding to get GPS coordinates
- Google Maps URL generation for direct links
- Interactive map preview in the admin panel

### 2. **Public Event Display**
- Full address shown on event details page
- Embedded Google Maps showing exact location
- "Open in Google Maps" button for directions
- Contact details section (optional for phone/email)

### 3. **Geocoding**
- Uses free OpenStreetMap Nominatim API (no API key required)
- Automatically finds coordinates from address text
- Generates shareable Google Maps links

## Default Location

**The Confucius Institute Building, University of Nairobi**
- **Street Address:** Arboretum Drive (Arboretum Road), Chiromo Campus
- **City:** Nairobi
- **Postal Code:** 00100
- **Country:** Kenya
- **Coordinates:** -1.2627°, 36.8015°

## Setup Instructions

### Step 1: Run Migration SQL

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project (ohhtrmsnmkdblkjvzyfn)
3. Open **SQL Editor**
4. Create a **New query**
5. Copy and paste the entire content from `ADD_LOCATION_TO_EVENTS.sql`
6. Click **RUN**

Expected result: Tables altered with 7 new columns and 2 new indexes created.

### Step 2: Verify Installation

Run this verification query in Supabase SQL Editor:

```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'events' 
AND column_name IN ('street_address', 'city', 'postal_code', 'country', 'latitude', 'longitude', 'google_maps_url')
ORDER BY column_name;
```

You should see 7 rows returned with the new columns.

## How to Use

### For Admins - Creating Events with Locations

1. Go to `/admin/events`
2. Fill in basic event details (title, dates, description, cover image)
3. Click **"Add Location Details"** button
4. Enter the venue address:
   - **Street Address:** (e.g., "Arboretum Drive, Chiromo Campus")
   - **City:** (default: Nairobi)
   - **Postal Code:** (default: 00100)
   - **Country:** (default: Kenya)
5. Click **"Find Coordinates"**
   - The system will geocode the address using OpenStreetMap
   - Latitude and longitude will auto-populate
   - Google Maps URL will be generated
6. Click **"Show Map Preview"** to verify the location is correct
7. Click **"Create event"** to save

### For Public Users - Viewing Event Locations

1. Go to any event details page
2. Scroll down to see the **"Event Location"** section
3. Full address is displayed in a clear format
4. Interactive Google Maps embed shows the exact location
5. Click **"Open in Google Maps"** for:
   - Turn-by-turn directions
   - Nearby parking
   - Public transportation options
   - Street view

## Technical Details

### Database Schema

```sql
-- New columns added to events table:
street_address text NOT NULL DEFAULT ''      -- Venue street address
city text NOT NULL DEFAULT 'Nairobi'         -- City name
postal_code text NOT NULL DEFAULT ''          -- Postal/ZIP code
country text NOT NULL DEFAULT 'Kenya'         -- Country name
latitude numeric(10, 8)                      -- Geographic latitude
longitude numeric(11, 8)                     -- Geographic longitude
google_maps_url text                         -- Google Maps link
```

### Components

**LocationManager.tsx** - Admin component for creating/editing locations
- Address input fields
- Automatic geocoding with error handling
- Map preview
- Coordinate display

**EventLocationDisplay.tsx** - Public component for showing locations
- Address display
- Contact information (optional)
- Embedded Google Map
- "Open in Google Maps" button

### API Integration

**Geocoding API:** OpenStreetMap Nominatim (free, no API key needed)
- Endpoint: `https://nominatim.openstreetmap.org/search`
- Rate limiting: 1 request per second
- Returns: Latitude, longitude, and display name

**Maps Display:** Google Maps Embed API (free for embedded maps)
- Endpoint: `https://www.google.com/maps/embed`
- No API key required for basic embeds
- Responsive and mobile-friendly

## Default Location Setup

To set all future events to the CI Building by default:

```sql
-- Run in Supabase SQL Editor
UPDATE public.events 
SET street_address = 'Arboretum Drive (Arboretum Road), Chiromo Campus',
    city = 'Nairobi',
    postal_code = '00100',
    country = 'Kenya',
    latitude = -1.2627,
    longitude = 36.8015,
    google_maps_url = 'https://www.google.com/maps/search/Confucius+Institute+University+of+Nairobi'
WHERE street_address = '' OR street_address IS NULL;
```

## Testing the Feature

### Create a Test Event

1. Admin: Go to `/admin/events`
2. Create event with title "Location Test"
3. Click "Add Location Details"
4. Enter the Confucius Institute address (provided above)
5. Click "Find Coordinates"
6. Verify coordinates show: Latitude: -1.262700, Longitude: 36.801500
7. Click "Show Map Preview"
8. Verify Google Map shows the correct location on Arboretum Road
9. Click "Create event"

### View on Public Page

1. Go to the home page `/`
2. Click on the "Location Test" event
3. Scroll down to "Event Location" section
4. Verify:
   - Full address is displayed
   - Google Map is embedded and shows the location
   - "Open in Google Maps" button works
5. Click the button and verify it opens Google Maps in a new tab

### Test Different Addresses

Try creating events at different locations in Nairobi:
- Kenyatta University
- JKUAT
- Technical University of Kenya
- Nairobi Hospital

## Troubleshooting

### Issue: Coordinates not found
**Solution:** 
- Ensure street address and city are entered
- Try using more specific addresses (include landmark names)
- Nominatim has rate limits - wait a few seconds between searches

### Issue: Map not showing on public page
**Solution:**
- Ensure coordinates are set (not NULL)
- Check browser console for errors
- Try a different event

### Issue: Google Maps embed shows wrong location
**Solution:**
- Re-geocode the address
- Verify latitude and longitude values
- Delete and recreate the event with correct address

### Issue: "Find Coordinates" button not working
**Solution:**
- Check internet connection
- Ensure street address is at least 5 characters
- Browser console may show CORS errors - this is normal for Nominatim

## Privacy & Performance

- **Geocoding:** Uses free, public OpenStreetMap API - no tracking
- **Maps Display:** Embedded maps from Google - standard privacy practices
- **Database:** Coordinates stored on your Supabase (encrypted at rest)
- **Performance:** Coordinates pre-calculated, no real-time API calls for display

## Future Enhancements

Consider adding these features:

1. **Bulk Geocoding** - Geocode all events at once
2. **Location Search** - Find events by proximity ("events near me")
3. **Venue Management** - Create reusable venue profiles
4. **Travel Time Calculation** - Show travel time from current location
5. **Multiple Venues** - Support multi-location events
6. **Parking Info** - Add parking details and maps
7. **Accessibility Info** - Wheelchair access, accessible entrances
8. **QR Code** - Display location QR code on tickets

## Contact Information

For the Confucius Institute at University of Nairobi:
- **Website:** https://confucius.uonbi.ac.ke/
- **Phone:** (Contact the institute directly)
- **Email:** (Contact the institute directly)
- **Address:** P.O. Box 30197-00100, Nairobi, Kenya

---

**Setup Date:** August 2026  
**Last Updated:** August 14, 2026  
**Supported Browsers:** All modern browsers (Chrome, Firefox, Safari, Edge)  
**Mobile:** Fully responsive on iOS and Android
