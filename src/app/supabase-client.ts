import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://tgwpfdlzresbkhpxcpcd.supabase.co',  // tu URL
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRnd3BmZGx6cmVzYmtocHhjcGNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxMTUxOTgsImV4cCI6MjA3MjY5MTE5OH0.RIr393Qn6kDM2NDkOaCyf1c68b_81aX4zYc4b1t8HfQ'  // tu anon key
);
