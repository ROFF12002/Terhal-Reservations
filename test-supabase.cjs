import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(url, key);

async function test() {
  const { data, error } = await supabase
    .from('active_users')
    .select('*')
    .eq('email', 'Khalerdkolkolkol@gmail.com');
    // Using eq first just to see what happens
  
  console.log("Data:", data);
  console.log("Error:", error);
}

test();
