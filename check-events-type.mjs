import { createClient } from '@supabase/supabase-js';
const url = 'https://ohhtrmsnmkdblkjvzyfn.supabase.co';
const service = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NjU0MDI4MywiZXhwIjoyMTAyMTE2MjgzfQ.TOlmeMlkWRV3LIG5fotU1IOFnfiMN_Uam8v2n-hRIy0';
const supabase = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await supabase.from('events').select('*').limit(1);
console.log('events query', error ? error.message : 'ok', data?.length ?? 0);
const { data: cols, error: colsErr } = await supabase.rpc('pg_get_tabledef', { schemaname: 'public', tablename: 'events' }).catch(() => ({ data: null, error: { message: 'rpc unavailable' } }));
console.log('rpc result', colsErr ? colsErr.message : cols);
