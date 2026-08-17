import { createClient } from '@supabase/supabase-js';
import GoogleSheetsClient, { type AttendanceRecord } from './sheets-client';

type SupabaseRecord = {
  id: string;
  reg_code: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  event_id: string;
  event?: {
    name: string;
  };
  package?: {
    name: string;
  };
  checked_in: boolean;
  check_in_time: string | null;
  check_in_staff_id: string | null;
  check_in_notes: string | null;
  updated_at: string;
};

class AttendanceSyncService {
  private supabase: ReturnType<typeof createClient>;
  private sheetsClient: GoogleSheetsClient;

  constructor(
    supabaseUrl: string,
    supabaseKey: string,
    googleSheetsCredentials: string,
    spreadsheetId: string
  ) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
    this.sheetsClient = new GoogleSheetsClient(googleSheetsCredentials, spreadsheetId);
  }

  /**
   * Sync a single attendance record to Google Sheets
   * Called when check-in or QR scan happens
   */
  async syncToSheets(regCode: string): Promise<void> {
    try {
      // Fetch the registration with related data
      const { data: registration, error } = await this.supabase
        .from('registrations')
        .select(
          `
          id,
          reg_code,
          email,
          first_name,
          last_name,
          phone,
          event_id,
          events(name),
          packages(name),
          checked_in,
          check_in_time,
          check_in_staff_id,
          check_in_notes,
          updated_at
        `
        )
        .eq('reg_code', regCode)
        .single();

      if (error) {
        console.error('Error fetching registration:', error);
        throw error;
      }

      const record = this.mapSupabaseToAttendance(registration as SupabaseRecord);
      await this.sheetsClient.updateAttendanceRecord(regCode, record);
      
      console.log(`✓ Synced attendance for ${regCode} to Google Sheets`);
    } catch (error) {
      console.error(`Error syncing ${regCode} to sheets:`, error);
      throw error;
    }
  }

  /**
   * Bulk sync - send all registrations to Google Sheets
   * Useful for initial setup or periodic full sync
   */
  async syncAllToSheets(): Promise<void> {
    try {
      const { data: registrations, error } = await this.supabase
        .from('registrations')
        .select(
          `
          id,
          reg_code,
          email,
          first_name,
          last_name,
          phone,
          event_id,
          events(name),
          packages(name),
          checked_in,
          check_in_time,
          check_in_staff_id,
          check_in_notes,
          updated_at
        `
        );

      if (error) {
        console.error('Error fetching registrations:', error);
        throw error;
      }

      // Initialize sheet with headers
      await this.sheetsClient.initializeSheet();

      // Add each record
      for (const reg of registrations || []) {
        const record = this.mapSupabaseToAttendance(reg as SupabaseRecord);
        await this.sheetsClient.updateAttendanceRecord(reg.reg_code, record);
      }

      console.log(`✓ Synced ${registrations?.length || 0} records to Google Sheets`);
    } catch (error) {
      console.error('Error in bulk sync:', error);
      throw error;
    }
  }

  /**
   * Sync from Google Sheets back to Supabase
   * For bidirectional sync
   */
  async syncFromSheets(): Promise<void> {
    try {
      const sheetRecords = await this.sheetsClient.getAttendanceRecords();

      for (const sheetRecord of sheetRecords) {
        // Check if registration exists
        const { data: existing } = await this.supabase
          .from('registrations')
          .select('id, checked_in, check_in_time, check_in_notes')
          .eq('reg_code', sheetRecord.reg_code)
          .single();

        if (existing) {
          // Update with data from sheets if it differs
          if (
            existing.checked_in !== sheetRecord.checked_in ||
            existing.check_in_time !== sheetRecord.check_in_time ||
            existing.check_in_notes !== sheetRecord.check_in_notes
          ) {
            const { error } = await this.supabase
              .from('registrations')
              .update({
                checked_in: sheetRecord.checked_in,
                check_in_time: sheetRecord.check_in_time,
                check_in_notes: sheetRecord.check_in_notes,
              })
              .eq('reg_code', sheetRecord.reg_code);

            if (error) {
              console.error(`Error updating ${sheetRecord.reg_code}:`, error);
            } else {
              console.log(`✓ Updated ${sheetRecord.reg_code} from Google Sheets`);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error syncing from sheets:', error);
      throw error;
    }
  }

  /**
   * Map Supabase registration to attendance record format
   */
  private mapSupabaseToAttendance(reg: SupabaseRecord): AttendanceRecord {
    return {
      reg_code: reg.reg_code,
      email: reg.email,
      first_name: reg.first_name,
      last_name: reg.last_name,
      phone: reg.phone || '',
      event_name: reg.event?.name || '',
      event_id: reg.event_id,
      package_name: reg.package?.name || '',
      checked_in: reg.checked_in,
      check_in_time: reg.check_in_time,
      check_in_staff: reg.check_in_staff_id || null,
      check_in_notes: reg.check_in_notes,
      last_updated: new Date(reg.updated_at).toISOString(),
    };
  }

  /**
   * Share the Google Sheet with user
   */
  async shareSheet(userEmail: string): Promise<void> {
    try {
      await this.sheetsClient.shareWithUser(userEmail);
      console.log(`✓ Shared Google Sheet with ${userEmail}`);
    } catch (error) {
      console.error('Error sharing sheet:', error);
      throw error;
    }
  }
}

export default AttendanceSyncService;
