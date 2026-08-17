import { createClient } from '@supabase/supabase-js';
const url = 'https://ohhtrmsnmkdblkjvzyfn.supabase.co';
const anon = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1NDAyODMsImV4cCI6MjEwMjExNjI4M30.B8q7vHoV01cJEiAqYXl9S9VPKmLR326HR3Pyr-3j9Lk';
const service = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NjU0MDI4MywiZXhwIjoyMTAyMTE2MjgzfQ.TOlmeMlkWRV3LIG5fotU1IOFnfiMN_Uam8v2n-hRIy0';
const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
for (const tbl of ['events','registrations','user_roles','profiles','packages','perks','redemptions','contact_messages']) {
  const { data, error } = await admin.from(tbl).select('*').limit(1);
  console.log(tbl, error ? `ERROR: ${error.message}` : `OK ${data?.length ?? 0} rows`);
}
