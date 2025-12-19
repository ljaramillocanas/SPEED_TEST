
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Allow module to load even if env vars are missing (for CLI usage)
export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey)
  : {
    from: () => { throw new Error('Missing Supabase environment variables'); },
    storage: { from: () => { throw new Error('Missing Supabase environment variables'); } }
  } as any;
