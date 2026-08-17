import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ohhtrmsnmkdblkjvzyfn.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oaHRybXNubWtkYmxranZ6eWZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY1NDAyODMsImV4cCI6MjEwMjExNjI4M30.B8q7vHoV01cJEiAqYXl9S9VPKmLR326HR3Pyr-3j9Lk';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTables() {
  try {
    console.log('🔍 Checking Supabase connection...\n');
    
    // Check for events table
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .limit(1);
    
    if (error) {
      console.log('❌ Events table error:', error.message);
    } else {
      console.log('✅ Events table EXISTS\! Connected\!');
      console.log('📝 Sample event data:', data);
    }
    
  } catch (err) {
    console.error('❌ Connection error:', err.message);
  }
}

checkTables();
