# Manual Setup Guide - Create Tables & Storage Bucket

## Part 1: Create Tables via Supabase Dashboard

Go to: https://supabase.com/dashboard/project/ohhtrmsnmkdblkjvzyfn

### Table 1: events
1. Click **Tables** (left sidebar)
2. Click **Create a new table**
3. Name: `events`
4. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `title` (text, required)
   - `description` (text, optional)
   - `venue` (text, optional)
   - `starts_at` (timestamptz, required)
   - `ends_at` (timestamptz, optional)
   - `cover_image_url` (text, optional)
   - `is_published` (boolean, default: true)
   - `created_at` (timestamptz, default: now())
5. Click **Save**

---

### Table 2: perks
1. Click **Create a new table**
2. Name: `perks`
3. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `event_id` (UUID, Foreign Key → events.id, required)
   - `name` (text, required)
   - `sort_order` (int, default: 0)
   - `created_at` (timestamptz, default: now())
4. Click **Save**

---

### Table 3: packages
1. Click **Create a new table**
2. Name: `packages`
3. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `event_id` (UUID, Foreign Key → events.id, required)
   - `name` (text, required)
   - `description` (text, optional)
   - `price` (numeric, default: 0)
   - `sort_order` (int, default: 0)
   - `created_at` (timestamptz, default: now())
4. Click **Save**

---

### Table 4: package_perks
1. Click **Create a new table**
2. Name: `package_perks`
3. Add these columns:
   - `package_id` (UUID, Foreign Key → packages.id, required)
   - `perk_id` (UUID, Foreign Key → perks.id, required)
   - Set **Primary Key**: Check both `package_id` and `perk_id`
4. Click **Save**

---

### Table 5: registrations
1. Click **Create a new table**
2. Name: `registrations`
3. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `event_id` (UUID, Foreign Key → events.id, required)
   - `package_id` (UUID, Foreign Key → packages.id, optional)
   - `reg_code` (text, required, Unique)
   - `title` (text, default: 'Mr')
   - `first_name` (text, required)
   - `last_name` (text, required)
   - `email` (text, required)
   - `phone` (text, optional)
   - `institution` (text, optional)
   - `specialization` (text, optional)
   - `category` (text, default: 'student')
   - `attendance_mode` (text, default: 'onsite')
   - `check_in_method` (text, optional)
   - `checked_in_at` (timestamptz, optional)
   - `checked_in_by` (UUID, optional)
   - `checkin_note` (text, optional)
   - `created_at` (timestamptz, default: now())
4. Click **Save**

---

### Table 6: redemptions
1. Click **Create a new table**
2. Name: `redemptions`
3. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `registration_id` (UUID, Foreign Key → registrations.id, required)
   - `perk_id` (UUID, Foreign Key → perks.id, required)
   - `redeemed_at` (timestamptz, default: now())
   - `redeemed_by` (UUID, optional)
   - Set **Unique Constraint**: Check both `registration_id` and `perk_id`
4. Click **Save**

---

### Table 7: contact_messages
1. Click **Create a new table**
2. Name: `contact_messages`
3. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `name` (text, required)
   - `email` (text, required)
   - `subject` (text, optional)
   - `message` (text, required)
   - `status` (text, default: 'new')
   - `created_at` (timestamptz, default: now())
4. Click **Save**

---

### Table 8: guest_qr_codes
1. Click **Create a new table**
2. Name: `guest_qr_codes`
3. Add these columns:
   - `id` (UUID, Primary Key, default: gen_random_uuid())
   - `event_id` (UUID, Foreign Key → events.id, required)
   - `qr_code_link` (text, required)
   - `created_at` (timestamptz, default: now())
   - `created_by` (UUID, Foreign Key → auth.users.id, required)
   - `used_at` (timestamptz, optional)
   - `used_by_registration_id` (UUID, Foreign Key → registrations.id, optional)
4. Click **Save**

---

## Part 2: Create Storage Bucket for Images

1. Go to **Storage** (left sidebar in Supabase)
2. Click **Create a new bucket**
3. Name: `event-images`
4. Make it **Public** (toggle on)
5. Click **Create bucket**

---

## Part 3: Set Storage Policies

1. Click on the **event-images** bucket
2. Go to **Policies** tab
3. Click **New Policy** (or Create Policy)
4. Create 3 policies:

### Policy 1: Allow Public Read
- Name: "Allow public read"
- Operation: SELECT
- Target roles: Public (anon)
- USING expression: `true`
- Click **Save**

### Policy 2: Allow Authenticated Upload
- Name: "Allow authenticated upload"
- Operation: INSERT
- Target roles: Authenticated
- WITH CHECK expression: `true`
- Click **Save**

### Policy 3: Allow Authenticated Delete
- Name: "Allow authenticated delete"
- Operation: DELETE
- Target roles: Authenticated
- USING expression: `true`
- Click **Save**

---

## Part 4: Verify Everything

Once done, run this query in **SQL Editor** to verify:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

You should see:
- contact_messages ✅
- events ✅
- guest_qr_codes ✅
- packages ✅
- package_perks ✅
- perks ✅
- profiles ✅ (already exists)
- redemptions ✅
- registrations ✅
- user_roles ✅ (already exists)

---

## Part 5: Check Storage Bucket

Go to **Storage** and verify:
- `event-images` bucket exists ✅
- It's marked as **Public** ✅

---

## Done! ✅

Now try creating an event in `/admin/events` with an image upload. Both errors should be fixed!

If you still get errors, tell me which step failed and I'll help debug it.
