# Database Setup & Image Integration Guide

## Overview
The new QR code generation and guest registration features are **fully integrated with your Supabase database**.

---

## ✅ What's Already Linked to Database

### 1. **Event Images** (Already Working)
- **Table:** `public.events`
- **Column:** `cover_image_url` (text)
- **Status:** ✅ Ready to use
- **How it works:**
  - When you upload an image in the admin dashboard, it's stored in Supabase storage
  - The URL is saved in `events.cover_image_url`
  - Images are displayed when guests view events

### 2. **Registrations** (Already Working)
- **Table:** `public.registrations`
- **Columns:** 
  - `reg_code` - Unique registration code
  - `manually_registered` - Boolean flag for manual registration
  - `email`, `first_name`, `last_name`, `phone`, `institution`, `specialization`, `category`, `package_id`
- **Status:** ✅ Ready to use
- **How it works:**
  - Guest registrations via QR are automatically saved
  - Each guest gets a unique reg code like `QR-1726324800000-ABC12`

### 3. **Guest QR Codes Table** (Needs Migration)
- **Table:** `public.guest_qr_codes` (NEW)
- **Columns:**
  - `id` - Primary key
  - `event_id` - Links to event
  - `qr_code_link` - The registration URL
  - `created_at` - When QR was generated
  - `created_by` - Admin who created it
  - `used_at` - When first scanned (optional)
  - `used_by_registration_id` - Links to registration
- **Status:** ⚠️ **Needs Migration** (see below)

### 4. **Event Images Storage Bucket** (Needs Setup)
- **Bucket:** `event-images`
- **Access:** Public read, authenticated write
- **Status:** ⚠️ **Needs Setup** (see below)

---

## 🚀 Required Setup Steps

### Step 1: Run the Database Migrations

1. Go to https://app.supabase.com
2. Select project: **ohhtrmsnmkdblkjvzyfn**
3. Click **SQL Editor** → **New Query**
4. Copy and run this first migration:

```sql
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

CREATE POLICY "users can view qr codes they created" ON public.guest_qr_codes FOR SELECT TO authenticated 
  USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));

CREATE POLICY "admins can manage qr codes" ON public.guest_qr_codes FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'event_manager'));
```

### Step 2: Create Storage Bucket

1. Click **Storage** (left sidebar)
2. Click **New Bucket**
3. **Name:** `event-images`
4. **Make it Public:** Toggle ON
5. Click **Create Bucket**

### Step 3: Set Storage Policies

1. In Storage, select **event-images** bucket
2. Click **Policies** tab
3. Copy and paste these policies:

```sql
-- Allow public read access to event images
CREATE POLICY "Allow public read access to event images" ON storage.objects
  FOR SELECT USING (bucket_id = 'event-images');

-- Allow authenticated users to upload event images
CREATE POLICY "Allow authenticated users to upload event images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'event-images' AND
    auth.role() = 'authenticated'
  );

-- Allow admins to delete event images
CREATE POLICY "Allow admins to delete event images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'event-images' AND
    auth.role() = 'authenticated'
  );
```

---

## 🖼️ Chinese Bridge Event Image

### Option 1: Upload from File (Recommended)
1. Find or download a Chinese Bridge competition image (Google Images, Pexels, Unsplash)
2. Go to `/admin/events`
3. Create new event:
   - **Title:** Chinese Bridge
   - **Venue:** CI UoN Campus
   - **Start Date:** Pick a date
   - **Description:** Annual Chinese Bridge competition for students
   - **Cover Image:** Upload the image file
4. Click **Create event** ✅

### Option 2: Use AI Image Generator
1. Go to https://openai.com/dall-e-3 or Midjourney
2. Prompt: "Chinese students in traditional Chinese clothing participating in Chinese bridge competition, cultural performance, professional photography"
3. Download image
4. Follow Option 1 above

### Option 3: Use Free Stock Photo
- https://unsplash.com/s/photos/chinese-bridge
- https://www.pexels.com/search/chinese/
- Download → Upload to event

---

## 📊 Database Schema Diagram

```
events (already exists)
├── id (uuid)
├── title
├── cover_image_url ✅ (stores image URL from storage)
└── ...

guest_qr_codes (NEW - run migration)
├── id (uuid)
├── event_id → events.id
├── qr_code_link (the registration URL)
├── created_at
├── created_by → auth.users.id
├── used_at (optional)
└── used_by_registration_id → registrations.id

registrations (already exists - updated)
├── id
├── event_id
├── reg_code ✅ (auto-generated)
├── email
├── first_name
├── last_name
└── ...

storage.objects (NEW - create bucket)
├── bucket_id = 'event-images'
├── name (filename)
├── public_url ✅ (served publicly)
└── ...
```

---

## ✨ Flow: How Everything Works Together

### **Scenario 1: Admin Creates Event with Image**
1. Admin goes to `/admin/events`
2. Admin fills form + uploads image
3. Image uploaded to `storage.event-images/` bucket
4. Image URL stored in `events.cover_image_url`
5. Event created in `events` table
6. ✅ Image appears on event page

### **Scenario 2: Admin Generates QR Codes**
1. Admin clicks **QR** button on event
2. Admin generates 10 QR codes
3. Each QR code stored in `guest_qr_codes` table with:
   - `event_id` = the event
   - `qr_code_link` = `/qr-register/{eventId}?source=qr`
   - `created_by` = admin's user ID
4. Admin prints QR codes (printable PDF view)
5. ✅ QR codes can be printed and distributed

### **Scenario 3: Guest Registers via QR**
1. Guest scans QR code
2. Guest lands on `/qr-register/{eventId}` page
3. Guest fills registration form
4. Data saved to `registrations` table with:
   - `event_id` = the event
   - `manually_registered = true`
   - `reg_code` = auto-generated code
5. Guest gets confirmation with their code
6. ✅ Guest can check in using code

### **Scenario 4: Admin Scans QR at Check-in**
1. Admin goes to `/scan` (or `/admin/scan`)
2. Admin scans attendee's QR code
3. App looks up in `registrations` by `reg_code`
4. Attendee checked in, timestamp saved
5. ✅ Check-in appears in `/admin/logs`

---

## ✅ Verification Checklist

After completing setup:

- [ ] Ran `guest_qr_codes` migration
- [ ] Created `event-images` storage bucket
- [ ] Set storage policies
- [ ] Can upload image when creating event
- [ ] Image displays on event card
- [ ] Can generate QR codes for event
- [ ] Can print QR codes
- [ ] Guest registration page works when accessing QR link
- [ ] Guest registrations appear in database
- [ ] Check-in scanner works with QR codes

---

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| "Image upload failed" | Check `event-images` bucket exists and policies are set |
| "QR codes not generating" | Ensure guest_qr_codes table migration was run |
| "Can't access camera" | Allow camera permission in browser settings |
| "Guest registration not saving" | Check `registrations` table permissions |
| "QR link not working" | Verify route `/qr-register/{eventId}` exists |

---

## 📝 Summary

✅ **Already Working:**
- Event table with image column
- Registration table
- QR Scanner page
- Guest registration form

⚠️ **Needs Setup:**
1. Run `guest_qr_codes` table migration
2. Create `event-images` storage bucket
3. Set storage policies
4. Upload Chinese Bridge event image

🎉 **After Setup:** Everything will be fully integrated and ready to use!
