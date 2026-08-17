const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://ohhtrmsnmkdblkjvzyfn.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1NDAyODMsImV4cCI6MjEwMjExNjI4M30.B8q7vHoV01cJEiAqYXl9S9VPKmLR326HR3Pyr-3j9Lk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTables() {
  try {
    // Check for events table
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .limit(1);
    
    if (error) {
      console.log('❌ Events table error:', error.message);
    } else {
      console.log('✅ Events table exists\! Sample data:', data);
    }
    
    // List all tables in public schema
    const { data: tables, error: tableError } = await supabase
      .rpc('get_tables', {})
      .catch(() => ({ data: null, error: { message: 'RPC not available' } }));
    
    if (tables) {
      console.log('📊 All tables:', tables);
    }
    
  } catch (err) {
    console.error('Error:', err.message);
  }
}

checkTables();
