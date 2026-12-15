-- Run against the `devpilot` database if `users` contains the accidental
-- column named `github_id,unique` reported by MySQL.
-- First inspect the table and back up any data stored in that column.
SHOW COLUMNS FROM users;

-- The entity maps GitHub IDs to `github_id`. Remove the accidental extra
-- column after confirming the correctly named `github_id` column exists.
ALTER TABLE users DROP COLUMN `github_id,unique`;
