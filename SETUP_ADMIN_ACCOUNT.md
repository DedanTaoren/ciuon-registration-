# 🔐 Admin Account Setup - ciuon2005@gmail.com

**Email:** ciuon2005@gmail.com
**Password:** CiuonAdmin
**Role:** admin

---

## Method 1: Create via App (Recommended)

### Step 1: Sign Up
1. Go to your app at `/auth`
2. Click **Sign up**
3. Enter email: `ciuon2005@gmail.com`
4. Enter password: `CiuonAdmin`
5. Verify email (check ciuon2005@gmail.com inbox)

### Step 2: Get User ID
1. Go to Supabase: https://app.supabase.com
2. Select project: **ohhtrmsnmkdblkjvzyfn**
3. Go to **Authentication > Users**
4. Find user: ciuon2005@gmail.com
5. Copy the **User ID** (long alphanumeric string)

### Step 3: Assign Admin Role
1. In Supabase, go to **SQL Editor**
2. Create new query and run this (replace USER-ID):

```sql
-- Assign admin role
INSERT INTO user_roles (user_id, role)
VALUES ('USER-ID-HERE', 'admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';

-- Create profile entry
INSERT INTO profiles (id, email, full_name, role)
VALUES ('USER-ID-HERE', 'ciuon2005@gmail.com', 'Admin', 'admin')
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

### Step 4: Log In
1. Log out (if already logged in)
2. Go to `/auth` → Sign in
3. Email: `ciuon2005@gmail.com`
4. Password: `CiuonAdmin`
5. Access admin panel at `/admin` ✓

---

## Method 2: Create via Supabase Admin API (Advanced)

If you have Supabase Admin credentials, use this:

```bash
# Set environment variables
SUPABASE_URL="https://ohhtrmsnmkdblkjvzyfn.supabase.co"
SUPABASE_ADMIN_KEY="your-service-role-key-here"  # Get from Settings > API

# Create user
curl -X POST "$SUPABASE_URL/auth/v1/admin/users" \
  -H "Authorization: Bearer $SUPABASE_ADMIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ciuon2005@gmail.com",
    "password": "CiuonAdmin",
    "email_confirm": true
  }'
```

Then run the SQL commands from Method 1, Step 3.

---

## ✅ Verification

After creating account, verify it works:

1. **Log in at `/auth`:**
   - Email: ciuon2005@gmail.com
   - Password: CiuonAdmin

2. **Access admin panel:**
   - Go to `/admin`
   - Should see dashboard, attendees, events, logs, PIN station

3. **Check in Supabase:**
   - Auth > Users → Should see ciuon2005@gmail.com
   - SQL Editor → Run:
   ```sql
   SELECT * FROM user_roles WHERE user_id = (SELECT id FROM auth.users WHERE email = 'ciuon2005@gmail.com');
   ```
   - Should return role: `admin`

---

## 🚨 Important Security Notes

⚠️ **Password:** CiuonAdmin is simple. Consider:
- Changing to stronger password: 16+ characters, mix of UPPERCASE, lowercase, numbers, symbols
- Enable two-factor authentication in Supabase

⚠️ **Email:** ciuon2005@gmail.com should be monitored for:
- Password reset requests
- Login notifications
- System alerts

⚠️ **Don't share:**
- Service Role Key (API)
- Admin credentials with unauthorized people
- Database credentials

---

## 📋 Admin Features Available

Once logged in with ciuon2005@gmail.com, you'll have access to:

✅ **Dashboard** - Analytics & stats
✅ **Attendees** - Manage registrations
  - Manual registration
  - PIN generation
  - Check-in management
  - CSV export
✅ **Events** - Create & manage events
✅ **Logs** - Detailed attendance history with filtering
✅ **PIN Station** - Alternative check-in for students without phones
✅ **Staff** - Manage staff accounts
✅ **Messages** - Handle inquiries

---

**Ready to go!** Follow Method 1 (Steps 1-4) to create your admin account. 🚀
