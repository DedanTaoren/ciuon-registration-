import { google } from 'googleapis';
import { JWT } from 'google-auth-library';

export type AttendanceRecord = {
  reg_code: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  event_name: string;
  event_id: string;
  package_name: string;
  checked_in: boolean;
  check_in_time: string | null;
  check_in_staff: string | null;
  check_in_notes: string | null;
  last_updated: string;
};

class GoogleSheetsClient {
  private sheets: ReturnType<typeof google.sheets>;
  private spreadsheetId: string;
  private auth: JWT;

  constructor(credentials: string, spreadsheetId: string) {
    const credentialsJson = JSON.parse(credentials);
    
    this.auth = new JWT({
      email: credentialsJson.client_email,
      key: credentialsJson.private_key,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    this.spreadsheetId = spreadsheetId;
  }

  async initializeSheet(): Promise<void> {
    const headers = [
      'Registration Code',
      'Email',
      'First Name',
      'Last Name',
      'Phone',
      'Event',
      'Package',
      'Checked In',
      'Check-In Time',
      'Check-In Staff',
      'Notes',
      'Last Updated',
      'Timestamp',
    ];

    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: "'Attendance'!A1:M1",
        valueInputOption: 'RAW_USER_ENTERED',
        requestBody: {
          values: [headers],
        },
      });
    } catch (error) {
      console.error('Error initializing sheet:', error);
      throw error;
    }
  }

  async addAttendanceRecord(record: AttendanceRecord): Promise<void> {
    const row = [
      record.reg_code,
      record.email,
      record.first_name,
      record.last_name,
      record.phone,
      record.event_name,
      record.package_name,
      record.checked_in ? 'Yes' : 'No',
      record.check_in_time || '',
      record.check_in_staff || '',
      record.check_in_notes || '',
      record.last_updated,
      new Date().toISOString(),
    ];

    try {
      // Append row to sheet
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: "'Attendance'!A:M",
        valueInputOption: 'RAW_USER_ENTERED',
        requestBody: {
          values: [row],
        },
      });
    } catch (error) {
      console.error('Error adding attendance record:', error);
      throw error;
    }
  }

  async updateAttendanceRecord(regCode: string, record: AttendanceRecord): Promise<void> {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: "'Attendance'!A:A",
      });

      const rows = response.data.values || [];
      const rowIndex = rows.findIndex((row: string[]) => row[0] === regCode);

      if (rowIndex === -1) {
        await this.addAttendanceRecord(record);
        return;
      }

      const row = [
        record.reg_code,
        record.email,
        record.first_name,
        record.last_name,
        record.phone,
        record.event_name,
        record.package_name,
        record.checked_in ? 'Yes' : 'No',
        record.check_in_time || '',
        record.check_in_staff || '',
        record.check_in_notes || '',
        record.last_updated,
        new Date().toISOString(),
      ];

      const range = `'Attendance'!A${rowIndex + 1}:M${rowIndex + 1}`;

      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: 'RAW_USER_ENTERED',
        requestBody: {
          values: [row],
        },
      });
    } catch (error) {
      console.error('Error updating attendance record:', error);
      try {
        await this.initializeSheet();
        await this.addAttendanceRecord(record);
      } catch (retryError) {
        console.error('Retry failed for attendance record sync:', retryError);
        throw retryError;
      }
    }
  }

  async getAttendanceRecords(): Promise<AttendanceRecord[]> {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: "'Attendance'!A2:M",
      });

      const rows = response.data.values || [];
      const records: AttendanceRecord[] = rows.map((row: string[]) => ({
        reg_code: row[0] || '',
        email: row[1] || '',
        first_name: row[2] || '',
        last_name: row[3] || '',
        phone: row[4] || '',
        event_name: row[5] || '',
        event_id: '', // Will need to map from event_name
        package_name: row[6] || '',
        checked_in: row[7] === 'Yes',
        check_in_time: row[8] || null,
        check_in_staff: row[9] || null,
        check_in_notes: row[10] || null,
        last_updated: row[11] || '',
      }));

      return records;
    } catch (error) {
      console.error('Error getting attendance records:', error);
      throw error;
    }
  }

  async shareWithUser(userEmail: string): Promise<void> {
    try {
      const drive = google.drive({ version: 'v3', auth: this.auth });
      
      await drive.permissions.create({
        fileId: this.spreadsheetId,
        requestBody: {
          role: 'editor',
          type: 'user',
          emailAddress: userEmail,
        },
      });
    } catch (error) {
      console.error('Error sharing sheet:', error);
      throw error;
    }
  }
}

export default GoogleSheetsClient;
