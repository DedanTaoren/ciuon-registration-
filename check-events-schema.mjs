import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://ohhtrmsnmkdblkjvzyfn.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1NDAyODMsImV4cCI6MjEwMjExNjI4M30.B8q7vHoV01cJEiAqYXl9S9VPKmLR326HR3Pyr-3j9Lk');
const { data, error } = await supabase.from('events').select('*').limit(1);
console.log('events query ->', error ? `ERROR: ${error.message}` : `OK ${data?.length ?? 0} rows`);
const { data: cols, error: colsErr } = await supabase
  .from('information_schema.columns')
  .select('column_name,data_type,is_nullable,ordinal_position')
  .eq('table_schema', 'public')
  .eq('table_name', 'events');
console.log('columns query ->', colsErr ? `ERROR: ${colsErr.message}` : JSON.stringify(cols, null, 2));
