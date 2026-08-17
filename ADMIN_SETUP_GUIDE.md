# Admin Setup & Credentials Guide

This guide explains how to set up admin accounts, manage credentials, and configure all admin features for the CI UoN Events system.

## Contents
1. [Admin Account Setup](#admin-account-setup)
2. [Creating Admin Users](#creating-admin-users)
3. [Admin Dashboard Features](#admin-dashboard-features)
4. [Attendance Management](#attendance-management)
5. [PIN-Based Check-in (Alternative to QR)](#pin-based-check-in)
6. [Generating Admin Credentials](#generating-admin-credentials)

---

## Admin Account Setup

### Prerequisites
- Your Supabase project must have a `profiles` table with role management
- Ensure you have the `user_roles` table set up for RBAC
- Email verified users will have access to admin panels

### Step 1: Create Your First Admin User

1. Go to your Supabase dashboard: https://app.supabase.com
2. Click on your project
3. Go to **Authentication > Users**
4. Click **Add user** or use the signup form in your app at `/auth`
5. Register with your email and password
   - Example: `admin@yourdomain.com`
6. Verify your email

### Step 2: Assign Admin Role

In Supabase SQL Editor, run this query (replace with your user ID):

```sql
-- First, get your user ID (check in Auth > Users)
-- Then run this to set yourself as admin:

INSERT INTO user_roles (user_id, role)
VALUES (
  'your-user-id-here',
  'admin'
)
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';

-- Also create a profile entry:
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'your-user-id-here',
  'admin@yourdomain.com',
  'Admin Name',
  'admin'
)
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

### Step 3: Log In and Verify

1. Go to your app and log in with your admin email and password
2. You should see the admin dashboard at `/admin`
3. You'll see tabs for:
   - **Analytics** - Dashboard with stats
   - **Attendees** - Manage registrations and check-ins
   - **Events** - Create and manage events
   - **Logs** - View detailed check-in history
   - **PIN Station** - PIN-based check-in for non-phone users

---

## Creating Admin Users

### For Staff Members

Admin users can create other staff accounts. Follow these steps for each staff member:

#### Method 1: Admin Staff Management
1. Log in as admin
2. Go to **Admin > Staff** (or ask your admin contact for the staff page URL)
3. Click **Add Staff Member**
4. Enter their details:
   - Full name
   - Email address
   - Phone (optional)
   - Role: `staff` or `admin`
5. They'll receive an email with a setup link
6. They create their own password when they first log in

#### Method 2: Supabase SQL (Manual)
If the staff management page isn't available:

```sql
-- 1. Copy the user ID from Auth > Users for the staff member
-- 2. Run these queries:

INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'staff-user-id',
  'staff@example.com',
  'Staff Name',
  'staff'
);

INSERT INTO user_roles (user_id, role)
VALUES (
  'staff-user-id',
  'staff'
);
```

### Role Levels
- **`admin`** - Full access to all features, including admin user management
- **`staff`** - Can check in attendees, manage perks, but cannot manage events/users
- **`user`** - Only their own registrations (default for attendees)

---

## Admin Dashboard Features

### 1. Analytics Dashboard (`/admin`)
- View registration and check-in statistics
- See attendance rates by category
- Perk redemption tracking
- Filter by event

**Features:**
- Real-time stats (updates every 15 seconds)
- Breakdown by category (Student, Staff, Other)
- Attendance mode breakdown (Onsite, Hybrid, Online)
- Perk redemption charts

### 2. Attendees Management (`/admin/attendees`)
- Search and filter registrations
- Check in attendees manually
- Generate PIN codes for non-phone users
- Reset perk redemptions
- Copy ticket links
- Register new attendees manually (without online form)

**Key Actions:**
- **Manage** - Open check-in panel with QR scanner
- **📱 PIN Check-in** - Generate PIN for students without phones
- **🔗 Copy Link** - Send ticket link to attendee
- **↻ Reset** - Clear all perk redemptions

### 3. Event Management (`/admin/events`)
- Create new events
- Edit event details
- Manage packages and perks
- View event registrations

### 4. Attendance Logs (`/admin/logs`)
- Detailed check-in history
- View who checked in, when, and how (QR, PIN, or manual)
- Filter by date, event, check-in method
- Export logs as CSV
- Staff member attribution (who checked them in)

**Columns:**
- Attendee name and email
- Registration code
- Check-in timestamp
- Method used (QR, PIN, Manual)
- Staff member who checked them in
- Notes from check-in

### 5. Messages Management (`/admin/messages`)
- View contact form submissions
- Track inquiry status
- Manage follow-ups

### 6. Staff Management (Site Admin Only)
- View all staff users
- Add new staff members
- Manage roles and permissions
- Deactivate accounts

---

## Attendance Management

### Download Attendance Data

#### Option 1: CSV Export
1. Go to **Admin > Attendees**
2. Use filters (event, search)
3. Click **📥 Attendees CSV** to download all attendee info
4. Click **📥 Check-in log CSV** to download only checked-in records
5. Open in Excel, Google Sheets, or your spreadsheet tool

#### Option 2: Google Sheets Sync
Your system syncs attendance to Google Sheets automatically:
1. Google Sheets created on first check-in (if configured)
2. Updates in real-time when attendees check in
3. Contains: email, name, event, check-in time, staff, notes
4. Accessible from any device online

See [GOOGLE_SHEETS_SETUP.md](./GOOGLE_SHEETS_SETUP.md) for complete setup.

#### Option 3: Attendance Logs
1. Go to **Admin > Logs**
2. Filter by:
   - Event
   - Date range
   - Check-in method (QR, PIN, Manual)
   - Attendee name/email
3. Click **📥 Export CSV** to download filtered logs

---

## PIN-Based Check-in

For students without smartphones or QR code readers.

### How It Works

**For Admin/Staff:**
1. Open attendee's record in **Admin > Attendees**
2. Click **📱 PIN Check-in** button
3. Click **Generate PIN** to create a random 6-digit code
4. Display PIN to student (or write it down)
5. Click **Complete Check-in** to record attendance
6. Student details appear on check-in log

**For Students (No Phone Access):**
1. Go to **PIN Check-in Station** (shared link by staff)
2. Event ID should be pre-selected by staff
3. Enter the PIN they were given
4. System confirms their name
5. They proceed with perk redemption/services

### Setting Up PIN Check-in Station

The PIN station is a dedicated page for check-in:
- URL: `https://yourdomain.com/admin/pin-station`
- Share this link with check-in desk staff
- Staff can set up a tablet or computer at the check-in point
- Students without phones can check in here

### PIN Specifications
- **Length:** 6 digits
- **Format:** Random numbers (e.g., `523641`)
- **Validity:** Can be used once, then marked as used
- **Valid Duration:** Until student checks in or 24 hours, whichever comes first

---

## Generating Admin Credentials

### API Credentials (Server Use Only)
For automated services, integrations, or cron jobs:

1. Go to Supabase dashboard
2. **Settings > API** (left sidebar)
3. You'll see:
   - **Service Role Key** (SECRET - for server only)
   - **Anon Key** (public, safe for browser)
   - **Project URL**

⚠️ **IMPORTANT:** Never expose Service Role Key in frontend code!

### Session Tokens (Browser Use)
- Automatically managed by Supabase Auth
- Valid for 1 hour (default)
- Automatically refresh in browser
- Stored securely in localStorage (encrypted)

### Resetting Credentials

**If you think credentials are exposed:**

1. Go to Supabase **Settings > API**
2. Click **Regenerate** next to the exposed key
3. Update environment variables immediately
4. Redeploy application
5. All old tokens become invalid

**Duration to fix:** Immediately (the old key still works briefly while you redeploy)

---

## Common Admin Tasks

### Registering an Attendee Manually

**Scenario:** Student shows up in person without pre-registration

1. Go to **Admin > Attendees**
2. Select the event from dropdown
3. Click **📝 Register Manually**
4. Fill in details:
   - Name (first + last)
   - Email
   - Phone (optional)
   - Institution, specialization (optional)
   - Category (Student/Staff/Other)
   - Attendance mode (Onsite/Hybrid/Online)
5. Click **Register Attendee**
6. System generates registration code automatically
7. Proceed with check-in using QR or PIN

### Checking In via QR Code

1. Go to **Admin > Attendees** or **Scan** (`/scan`)
2. Click **Start camera**
3. Point camera at attendee's ticket QR code
4. System auto-searches for registration
5. Check-in panel opens
6. Click **Mark checked in** or **Manual check-in with note**
7. Google Sheets syncs automatically

### Checking In via PIN

1. Attendee needs a PIN (generate from **Admin > Attendees > 📱 PIN Check-in**)
2. Attendee goes to **PIN Check-in Station** page
3. Types PIN code
4. System confirms identity and checks them in
5. Logged as "PIN" check-in method in logs

### Checking In Manually (No QR/PIN)

1. Open attendee in **Admin > Attendees > Manage**
2. Click **Manual check-in with note**
3. Enter reason/note (e.g., "Walked in, no QR")
4. System records check-in with timestamp and staff member

### Exporting Attendance

1. Filter attendees by event/date
2. Click **📥 Attendees CSV** (all info) or **📥 Check-in log CSV** (only checked in)
3. Open in Excel, Google Sheets, Mail Merge tools
4. Print, analyze, or send reports

---

## Troubleshooting Admin Access

### "Access Denied" when accessing admin pages

**Solution:**
1. Verify you're logged in (check top-right corner)
2. Check your user role:
   ```sql
   SELECT role FROM user_roles WHERE user_id = 'your-user-id';
   ```
3. If no role found, insert it:
   ```sql
   INSERT INTO user_roles (user_id, role) VALUES ('your-user-id', 'admin');
   ```
4. Hard refresh browser (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)

### Can't find Admin menu

The admin menu appears based on your role. If you don't see it:
1. Check that you have `admin` or `staff` role
2. Clear browser cache and cookies
3. Log out and back in
4. Try incognito/private browsing window

### PIN Check-in not working

1. Verify PIN was generated from **Admin > Attendees**
2. Check that event is selected at PIN station
3. Confirm PIN hasn't expired (24 hours from generation)
4. Try entering registration code instead of PIN
5. Check server logs for errors

### CSV export empty

1. Ensure filters are applied correctly
2. Click filter dropdown to verify event selection
3. Check that records exist for the filter criteria
4. Try exporting "Check-in log CSV" if "Attendees CSV" is empty
5. Try different date range

---

## Security Best Practices

### Admin Account Security
- ✅ Use strong passwords (16+ characters, mix of types)
- ✅ Enable two-factor authentication in Supabase
- ✅ Use unique email addresses for admin accounts
- ✅ Regular password changes (every 90 days)
- ✅ Revoke access for staff who leave

### Credential Security
- ✅ Never share Service Role Key
- ✅ Never commit credentials to git
- ✅ Rotate credentials quarterly
- ✅ Use environment variables, never hardcode
- ✅ Monitor API usage in Supabase dashboard

### Data Privacy
- ✅ Only collect necessary attendee information
- ✅ Secure deletion of old records (per GDPR/DPA)
- ✅ Limit access to PII on a need-to-know basis
- ✅ Encrypt sensitive data in transit and at rest
- ✅ Regular backups to prevent data loss

---

## Support & Resources

**Documentation:**
- [GOOGLE_SHEETS_SETUP.md](./GOOGLE_SHEETS_SETUP.md) - Attendance sync to Google Sheets
- [INTEGRATION_SUMMARY.md](./INTEGRATION_SUMMARY.md) - Complete integration details
- Supabase Docs: https://supabase.com/docs

**Quick Links:**
- Supabase Dashboard: https://app.supabase.com
- Your Project: https://ohhtrmsnmkdblkjvzyfn.supabase.co
- Admin Panel: `https://yourdomain.com/admin`
- PIN Station: `https://yourdomain.com/admin/pin-station`
- Scan (Mobile): `https://yourdomain.com/scan`

**Your Contact Email:**
peter.taoren@gmail.com

---

**Document Last Updated:** August 12, 2026
**System Version:** CI UoN Events v1.0
