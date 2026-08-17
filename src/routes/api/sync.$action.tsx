import { json, type LoaderFunctionArgs } from '@tanstack/start';
import { syncAttendanceToSheets, syncAllAttendanceToSheets, syncAttendanceFromSheets } from '~/server/attendance-sync.server';

/**
 * POST /api/sync/attendance/:regCode
 * Sync a single registration to Google Sheets
 */
export async function POST({ params, request }: LoaderFunctionArgs) {
  const { action } = params as { action: string };

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    if (action === 'sync-single') {
      const { regCode } = await request.json();
      if (!regCode) {
        return json({ error: 'Missing regCode' }, { status: 400 });
      }
      const result = await syncAttendanceToSheets(regCode);
      return json(result);
    } else if (action === 'sync-all') {
      const result = await syncAllAttendanceToSheets();
      return json(result);
    } else if (action === 'sync-from-sheets') {
      const result = await syncAttendanceFromSheets();
      return json(result);
    } else {
      return json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Sync error:', error);
    return json(
      { error: error instanceof Error ? error.message : 'Sync failed' },
      { status: 500 }
    );
  }
}
