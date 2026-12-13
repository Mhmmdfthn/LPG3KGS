-- Optional product image stored as a validated data URL for the current deployment.
ALTER TABLE products ADD COLUMN image_url text;
