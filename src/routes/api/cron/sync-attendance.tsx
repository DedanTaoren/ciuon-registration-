import { json } from '@tanstack/start';
import { syncAttendanceFromSheets } from '~/server/attendance-sync.server';

/**
 * Cron endpoint for bidirectional sync (calls every 30 minutes)
 * This runs as a scheduled task to sync changes from Google Sheets back to Supabase
 */
export async function GET() {
  const authHeader = new URL(new URL('http://localhost').href).searchParams.get('auth');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== cronSecret) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await syncAttendanceFromSheets();
    return json({
      success: true,
      message: result.message,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Cron sync error:', error);
    return json(
      {
        error: error instanceof Error ? error.message : 'Sync failed',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
