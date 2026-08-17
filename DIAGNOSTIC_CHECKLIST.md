# Diagnostic Checklist - Events Table & Image Upload Errors

## Step 1: Check if Tables Exist in Supabase

1. Go to: https://supabase.com/dashboard
2. Select project: `ohhtrmsnmkdblkjvzyfn`
3. Click **Tables** (left sidebar, under Data)
4. Look for these tables. **Record what you see:**

- [ ] `events` table exists?
- [ ] `registrations` table exists?
- [ ] `packages` table exists?
- [ ] `perks` table exists?
- [ ] `profiles` table exists?
- [ ] `user_roles` table exists?
- [ ] `contact_messages` table exists?
- [ ] `redemptions` table exists?

---

## Step 2: Check Storage Bucket

1. Click **Storage** (left sidebar)
2. Look for bucket named `event-images`
3. **Record:**
   - [ ] `event-images` bucket exists?
   - [ ] Bucket is marked as "Public"?

---

## Step 3: Check SQL Migrations History

1. Click **SQL Editor** (left sidebar)
2. Click **Saved queries** or **Your scripts**
3. Do you see any of these queries that were successfully run?
   - [ ] Query about creating `events` table?
   - [ ] Query about creating `event-images` bucket?

---

## Step 4: Check for Errors

If migrations haven't been applied:

**The tables are MISSING** → Run this to fix:

Go to SQL Editor → New Query → Copy & Paste the entire contents of:
`/Users/peterbarasa600icloud.com/Desktop/Project CI/ciuon/SUPABASE_MIGRATIONS_TO_APPLY.sql`

Then click **RUN** and wait for the green success message.

---

## Step 5: If You See an Error When Running Migrations

Copy the exact error message and we can fix it specifically.

Common errors:
- **"type app_role already exists"** → Some migrations ran partially
- **"relation events already exists"** → Tables already exist (good!)
- **"permission denied"** → Your Supabase account doesn't have rights

---

## What Error Are You Seeing?

Please check the above and report back which:
1. Tables ARE missing (or all exist?)
2. Storage bucket exists?
3. Any error when running the migration?
