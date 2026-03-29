-- Warning: This will completely wipe all authentication and encrypted data from the project.
-- Run this in your Supabase SQL Editor to perform a 100% factory reset.

-- 1. Truncate all custom tables to clear data (CASCADE handles dependencies)
TRUNCATE TABLE messages CASCADE;
TRUNCATE TABLE conversations CASCADE;
TRUNCATE TABLE profiles CASCADE;

-- 2. Wipe the central authentication users table entirely
DELETE FROM auth.users;
