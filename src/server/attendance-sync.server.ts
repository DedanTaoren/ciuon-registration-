import { json, type LoaderFunctionArgs } from '@tanstack/start';
import AttendanceSyncService from '~/integrations/google-sheets/sync-service.server';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const GOOGLE_SHEETS_CREDENTIALS = process.env.GOOGLE_SHEETS_CREDENTIALS || '';
const GOOGLE_SHEETS_ID = process.env.GOOGLE_SHEETS_ID || '';

/**
 * Sync a single attendance record to Google Sheets
 * Should be called when check-in happens
 */
export async function syncAttendanceToSheets(regCode: string) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GOOGLE_SHEETS_CREDENTIALS || !GOOGLE_SHEETS_ID) {
    throw new Error('Missing required environment variables for Google Sheets sync');
  }

  try {
    const syncService = new AttendanceSyncService(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      GOOGLE_SHEETS_CREDENTIALS,
      GOOGLE_SHEETS_ID
    );

    await syncService.syncToSheets(regCode);
    return { success: true, message: `Synced attendance for ${regCode}` };
  } catch (error) {
    console.error('Error syncing to sheets:', error);
    throw error;
  }
}

/**
 * Bulk sync all registrations to Google Sheets
 * Useful for initial setup or manual full sync
 */
export async function syncAllAttendanceToSheets() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GOOGLE_SHEETS_CREDENTIALS || !GOOGLE_SHEETS_ID) {
    throw new Error('Missing required environment variables for Google Sheets sync');
  }

  try {
    const syncService = new AttendanceSyncService(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      GOOGLE_SHEETS_CREDENTIALS,
      GOOGLE_SHEETS_ID
    );

    await syncService.syncAllToSheets();
    return { success: true, message: 'Synced all attendance records' };
  } catch (error) {
    console.error('Error syncing all to sheets:', error);
    throw error;
  }
}

/**
 * Sync from Google Sheets back to Supabase (bidirectional)
 * Can be called as a scheduled function or manually
 */
export async function syncAttendanceFromSheets() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GOOGLE_SHEETS_CREDENTIALS || !GOOGLE_SHEETS_ID) {
    throw new Error('Missing required environment variables for Google Sheets sync');
  }

  try {
    const syncService = new AttendanceSyncService(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      GOOGLE_SHEETS_CREDENTIALS,
      GOOGLE_SHEETS_ID
    );

    await syncService.syncFromSheets();
    return { success: true, message: 'Synced changes from Google Sheets to Supabase' };
  } catch (error) {
    console.error('Error syncing from sheets:', error);
    throw error;
  }
}

/**
 * Share Google Sheet with user email
 */
export async function shareGoogleSheet(userEmail: string) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GOOGLE_SHEETS_CREDENTIALS || !GOOGLE_SHEETS_ID) {
    throw new Error('Missing required environment variables for Google Sheets sync');
  }

  try {
    const syncService = new AttendanceSyncService(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      GOOGLE_SHEETS_CREDENTIALS,
      GOOGLE_SHEETS_ID
    );

    await syncService.shareSheet(userEmail);
    return { success: true, message: `Shared Google Sheet with ${userEmail}` };
  } catch (error) {
    console.error('Error sharing sheet:', error);
    throw error;
  }
}
