import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://mvltvqmwpntltbirriiq.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im12bHR2cW13cG50bHRiaXJyaWlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3NjMyMTcsImV4cCI6MjA4MDMzOTIxN30.tCPTgE2mStMoaxBNHDSvE9K1HpXfU4coogMyi3MKhzM'
);
