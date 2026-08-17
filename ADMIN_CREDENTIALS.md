# 🔐 Admin Login & Credentials Quick Start

**Your Project:** CI UoN Events System
**Supabase Project:** ohhtrmsnmkdblkjvzyfn.supabase.co
**Admin Email:** peter.taoren@gmail.com

---

## 🚀 Getting Admin Access (Step-by-Step)

### Step 1: Create Your Admin Account
1. Go to your app's `/auth` page
2. Click **Sign up**
3. Enter your email: `peter.taoren@gmail.com`
4. Create a strong password (16+ characters recommended)
5. Check your email and verify
6. Log in with your credentials

### Step 2: Assign Admin Role (SQL Query)
1. Go to Supabase Dashboard: https://app.supabase.com
2. Select your project: **ohhtrmsnmkdblkjvzyfn**
3. Click **SQL Editor** (left sidebar)
4. Create a new query and run this:

```sql
-- First, find your user ID
SELECT id, email FROM auth.users WHERE email = 'peter.taoren@gmail.com';

-- Copy the ID from results above, then run this (replace the ID):
INSERT INTO user_roles (user_id, role)
VALUES ('YOUR-USER-ID-FROM-ABOVE', 'admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';

-- Also create a profile entry:
INSERT INTO profiles (id, email, full_name, role)
VALUES ('YOUR-USER-ID-FROM-ABOVE', 'peter.taoren@gmail.com', 'Admin Name', 'admin')
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

### Step 3: Log In & Access Admin Panel
1. Log out and log back in
2. Go to `/admin` in your app
3. You should see:
   - 📊 Analytics Dashboard
   - 👥 Attendees Management
   - 📅 Events
   - 📋 Attendance Logs
   - 📱 PIN Check-in Station
   - 💬 Messages

---

## 📊 Admin Features You Now Have

### 1. **Attendance Dashboard** (`/admin`)
- View registrations, check-ins, perk redemptions
- Filter by event, see category breakdown
- Real-time stats updates every 15 seconds

### 2. **Attendee Management** (`/admin/attendees`)
- **Search** attendees by name, email, or registration code
- **Register manually** - Add walk-up attendees without online form
- **Generate PIN** - Create 6-digit PIN for students without phones
- **Check-in** - Mark attendance manually or via QR
- **Reset perks** - Clear redemptions if needed
- **Export CSV** - Download attendee lists or check-in logs

### 3. **Attendance Logs** (`/admin/logs`)
- View who checked in, when, and how
- Filter by:
  - 📅 Date range
  - 🎫 Event
  - 📱 Check-in method (QR, PIN, Manual)
  - 👤 Attendee name/email
- See staff member who checked them in
- Download CSV reports with all details
- Statistics for each method

### 4. **PIN Check-in Station** (`/admin/pin-station`)
- Dedicated page for checking in without QR
- Students enter their PIN code
- Perfect for: tablets at event desk, offline registration
- Alternative for students without smartphones

### 5. **Event Management** (`/admin/events`)
- Create new events
- Edit event details
- Manage packages and perks
- Set pricing

### 6. **Staff Management** (`/admin/staff`)
- Add new staff members
- Assign roles (admin, staff, etc.)
- Manage permissions
- Deactivate accounts

---

## 🔑 Your Credentials

### Supabase Console
- **Project URL:** https://app.supabase.com
- **Project ID:** ohhtrmsnmkdblkjvzyfn
- **Access:** Log in with GitHub or Google

### Your Admin Account
- **Email:** peter.taoren@gmail.com
- **Password:** *(your chosen password)*
- **Role:** admin
- **Access Level:** Full system access

### API Credentials (Server Use Only)
**Location:** Supabase > Settings > API

You'll see:
- **Project URL:** `https://ohhtrmsnmkdblkjvzyfn.supabase.co`
- **Anon Key** (public) - Safe for browser
- **Service Role Key** (SECRET) - Server only, never expose

⚠️ **Important:** Never share or commit Service Role Key!

---

## 🎯 Common Admin Tasks

### Register a Walk-up Attendee
1. Go to `/admin/attendees`
2. Select event from dropdown
3. Click **📝 Register Manually**
4. Fill in: Name, Email, Category, Mode
5. Click **Register Attendee**
6. System auto-generates registration code
7. Can now check in immediately

### Check Someone In (QR Code)
1. Go to `/admin/attendees` or `/scan`
2. Click **Start camera**
3. Point at QR code on ticket
4. Name appears → Click **Manage**
5. Click **Mark checked in**
6. Done! Syncs to Google Sheets automatically

### Check Someone In (PIN Code)
1. Go to `/admin/attendees`
2. Click **📱 PIN Check-in** on attendee row
3. Click **Generate PIN** → Shows 6 digits
4. Show to student (screen/print)
5. Click **Complete Check-in**
6. Logged as "PIN" method in logs

### Check Someone In (No QR/PIN - Manual)
1. Go to `/admin/attendees` → Click **Manage**
2. Click **Manual check-in with note**
3. Enter reason (e.g., "Walked in, lost ticket")
4. Click confirm
5. Logged as "manual" with note

### Download Attendance Report
1. Go to `/admin/attendees` or `/admin/logs`
2. Apply filters (event, date, name)
3. Click **📥 Download CSV**
4. Open in Excel, Google Sheets, etc.
5. Print, email, or analyze

### View Attendance Logs
1. Go to `/admin/logs`
2. Filter by:
   - Event ✓
   - Date range ✓
   - Method (QR/PIN/Manual) ✓
   - Attendee name ✓
3. See who checked in, staff member, time, notes
4. Export as CSV if needed

---

## 🔐 Security Tips

### Passwords
- Use 16+ characters with mix of: UPPERCASE, lowercase, numbers, symbols
- Change password every 90 days
- Never share or write down

### API Keys
- Service Role Key: **NEVER** share or commit to git
- Only store in environment variables
- Rotate quarterly
- Immediately if you think it's compromised

### Access
- Log out of `/admin` when you leave your computer
- Use two-factor authentication if available
- Only give admin access to trusted staff
- Review access logs regularly

### Data
- Only collect information you need
- Delete old records per privacy policy
- Backup regularly (Supabase does auto-backups)
- Never download data to unsecured devices

---

## 🆘 Troubleshooting

### Can't Log In
1. Verify email is correct: peter.taoren@gmail.com
2. Try password reset at `/auth`
3. Check email verified (Supabase > Auth > Users)
4. Clear browser cache (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)

### Don't See Admin Menu
1. Verify role is set to "admin":
   ```sql
   SELECT role FROM user_roles WHERE user_id = 'your-id';
   ```
2. Log out completely, close browser, log back in
3. Try incognito/private mode
4. If still missing, check database migration ran

### Can't Generate PIN
1. Verify you're on the Attendees page
2. Click **Manage** on the attendee first
3. Then click **📱 PIN Check-in** button
4. Make sure event is selected

### CSV Won't Download
1. Check filters are correct (event selected)
2. Verify records exist (should show "X records")
3. Try different browser
4. Try incognito/private mode
5. Check browser download settings

### Google Sheets Not Syncing
1. See [GOOGLE_SHEETS_SETUP.md](./GOOGLE_SHEETS_SETUP.md) for full troubleshooting
2. Verify credentials are set in environment variables
3. Check server logs for sync errors
4. Manually trigger sync via API

---

## 📞 Support

**Questions?** → See `ADMIN_SETUP_GUIDE.md` (full walkthrough)
**Features?** → See `ADMIN_FEATURES_SUMMARY.md` (complete details)
**Google Sheets?** → See `GOOGLE_SHEETS_SETUP.md` (setup & troubleshooting)
**Issues?** → Check server logs or contact developer

---

## ✅ Your Next Steps

1. ✅ Create admin account at `/auth`
2. ✅ Run SQL queries to assign admin role
3. ✅ Log in and access `/admin`
4. ✅ Test manual registration
5. ✅ Test QR check-in
6. ✅ Test PIN generation
7. ✅ Export CSV
8. ✅ Set up Google Sheets sync
9. ✅ Train staff on features
10. ✅ Start using for events!

---

**Ready to go!** Your admin dashboard is fully configured. 🎉

Last updated: August 12, 2026
