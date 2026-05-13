import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://ieebdwgqxgolrevglmuv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImllZWJkd2dxeGdvbHJldmdsbXV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2MjA0NTUsImV4cCI6MjA5NDE5NjQ1NX0.Y3I3LHUXaCmYRVzayIM_p__jQw48Vv__-w0jG6UZvr8";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
