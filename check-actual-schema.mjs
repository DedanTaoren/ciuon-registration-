import { createClient } from '@supabase/supabase-js';
const url = 'https://ohhtrmsnmkdblkjvzyfn.supabase.co';
const service = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NjU0MDI4MywiZXhwIjoyMTAyMTE2MjgzfQ.TOlmeMlkWRV3LIG5fotU1IOFnfiMN_Uam8v2n-hRIy0';
const supabase = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });

const tables = ['contact_messages','events','guest_qr_codes','package_perks','packages','perks','profiles','redemptions','registrations','user_roles'];
for (const table of tables) {
  try {
    const { data, error } = await supabase.from(table).select('*').limit(1);
    console.log(`${table}: ${error ? 'ERROR: ' + error.message : 'OK ' + (data?.length ?? 0) + ' rows'}`);
  } catch (e) {
    console.log(`${table}: EXCEPTION: ${e.message}`);
  }
}
