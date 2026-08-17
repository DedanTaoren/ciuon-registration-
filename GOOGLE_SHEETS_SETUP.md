# Google Sheets Attendance Integration

This guide explains how to set up bidirectional sync between your Supabase attendance database and Google Sheets.

## Features

✅ **Real-time sync**: Attendance records sync to Google Sheets immediately when check-in happens
✅ **Bidirectional**: Changes made in Google Sheets sync back to Supabase (every 30 minutes)
✅ **QR Code scanning**: Automatically syncs when attendees check in via QR code
✅ **Manual check-in**: Also syncs for manual check-ins in the admin panel
✅ **Full data sync**: Email, name, event, package, check-in time, notes, and more

## Prerequisites

1. Google Cloud Project with Sheets API enabled
2. Service Account credentials (JSON file)
3. Google Sheet created and shared
4. Environment variables configured

## Setup Steps

### 1. Create Google Cloud Project & Enable Sheets API

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing one
3. Search for "Google Sheets API" and click "Enable"
4. Go to "Credentials" → "Create Credentials" → "Service Account"
5. Fill in the details and click "Create and Continue"
6. On the "Grant this service account access to project" page, select "Editor" role
7. Click "Continue" → "Done"

### 2. Create Service Account Key

1. In Google Cloud Console, go to "Credentials"
2. Find your service account and click on it
3. Go to "Keys" tab → "Add Key" → "Create new key"
4. Choose "JSON" and click "Create"
5. Save the JSON file securely - you'll need this in Step 4

### 3. Create Google Sheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Create a new blank spreadsheet
3. Name it "CI UoN Attendance"
4. Copy the Sheet ID from the URL: `https://docs.google.com/spreadsheets/d/{SHEET_ID}/edit`

### 4. Configure Environment Variables

Add these variables to your `.env` file:

```bash
# Google Sheets Configuration
GOOGLE_SHEETS_ID=your_sheet_id_here
GOOGLE_SHEETS_CREDENTIALS='{"type":"service_account","project_id":"...","private_key":"...","client_email":"..."}'

# Cron Job Secret (for scheduled syncs)
CRON_SECRET=your_random_secret_key_here
```

**Getting GOOGLE_SHEETS_CREDENTIALS:**
- Open the JSON key file you downloaded from Google Cloud
- Copy the entire JSON content
- Paste it as a string (make sure to escape quotes properly)

Or use a simpler approach:
```bash
GOOGLE_SHEETS_CREDENTIALS='<paste entire JSON here>'
```

### 5. Deploy to Production

Push your changes to deploy:
```bash
git add .
git commit -m "feat: Add Google Sheets attendance sync integration"
git push
```

On your hosting platform (Vercel, etc.):
1. Go to project settings → Environment Variables
2. Add the three variables from Step 4
3. Redeploy

### 6. Set Up Scheduled Sync (Optional)

To enable bidirectional sync (Google Sheets → Supabase every 30 minutes):

**For Vercel:**
1. Go to project settings → Cron Jobs
2. Add new cron job:
   - Pattern: `0 */30 * * * *` (every 30 minutes)
   - URL: `https://your-domain.com/api/cron/sync-attendance?auth=YOUR_CRON_SECRET`
   - HTTP Method: GET

**For other platforms**, use external services like:
- [EasyCron](https://www.easycron.com)
- [cron-job.org](https://cron-job.org)
- AWS EventBridge
- Google Cloud Scheduler

URL: `https://your-domain.com/api/cron/sync-attendance?auth=YOUR_CRON_SECRET`

## How It Works

### Real-Time Sync (Check-in → Google Sheets)

When an attendee checks in (either via QR code or manual check-in):
1. Attendance is recorded in Supabase `registrations` table
2. CheckinPanel component triggers sync API call
3. Sync service fetches updated registration data
4. Data is pushed to Google Sheets (update existing row or add new)
5. User sees success toast notification

### Bidirectional Sync (Google Sheets → Supabase)

Runs every 30 minutes via cron job:
1. Scheduled task calls `/api/cron/sync-attendance`
2. Sync service fetches all records from Google Sheets
3. Compares with Supabase data
4. Updates any differences back to Supabase
5. Logs changes to console

## Google Sheets Format

The sheet auto-creates with these columns:

| Column | Data |
|--------|------|
| A | Registration Code (unique) |
| B | Email |
| C | First Name |
| D | Last Name |
| E | Phone |
| F | Event Name |
| G | Package Name |
| H | Checked In (Yes/No) |
| I | Check-In Time |
| J | Check-In Staff |
| K | Notes |
| L | Last Updated |
| M | Timestamp |

## API Endpoints

### Sync Single Registration
```bash
POST /api/sync/sync-single
Body: { "regCode": "CI-XXXX" }
```

### Sync All Registrations
```bash
POST /api/sync/sync-all
```

### Sync from Google Sheets (manual)
```bash
POST /api/sync/sync-from-sheets
```

### Scheduled Sync (cron)
```bash
GET /api/cron/sync-attendance?auth=YOUR_CRON_SECRET
```

## Troubleshooting

**Error: "Missing required environment variables"**
- Check that all three env vars are set correctly
- Make sure GOOGLE_SHEETS_CREDENTIALS is valid JSON (as a string)
- Verify GOOGLE_SHEETS_ID matches your sheet

**Error: "Permission denied" when accessing sheet**
- Go to Google Sheet → Share
- Add the service account email from your JSON credentials
- Grant "Editor" access

**Sync not happening**
- Check browser console for errors (F12)
- Check server logs for sync errors
- Verify cron job is running (check provider dashboard)
- Test manually: `POST /api/sync/sync-single`

**Data not updating from Google Sheets**
- Ensure cron job is configured correctly
- Check that changes are in the exact columns
- Data from Supabase takes priority in case of conflicts
- You can manually trigger via `/api/sync/sync-from-sheets`

## Next Steps

1. Test with a single check-in and verify Google Sheets updates
2. Configure cron job for bidirectional sync
3. Share the Google Sheet with team members
4. Set up automated backups of the sheet (Google Sheets → Drive)

## File Structure

```
src/
├── integrations/
│   └── google-sheets/
│       ├── sheets-client.ts       # Google Sheets API client
│       └── sync-service.server.ts # Sync logic
├── server/
│   └── attendance-sync.server.ts  # Server functions
├── components/
│   └── app/
│       └── CheckinPanel.tsx       # Updated with sync call
└── routes/
    └── api/
        ├── sync.$action.tsx       # Sync API endpoints
        └── cron/
            └── sync-attendance.tsx # Scheduled sync
```
