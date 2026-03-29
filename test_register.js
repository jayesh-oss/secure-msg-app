const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const env = fs.readFileSync('.env.local', 'utf8');
const url = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)[1].trim();
const key = env.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)[1].trim();

const supabase = createClient(url, key);

async function testRegister() {
  console.log("Signing up test user...");
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: 'test_auto_script@test.com',
    password: 'password123',
    options: { data: { username: 'testscript' } }
  });

  if (authError) {
    console.error("Auth Error:", authError);
    return;
  }

  console.log("User signed up:", authData.user.id);

  console.log("Attempting to insert profile...");
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      username: 'testscript',
      public_key: '{}'
    });

  if (profileError) {
    console.error("Profile Insert Error:", profileError);
  } else {
    console.log("Profile inserted successfully!");
  }
}

testRegister();
