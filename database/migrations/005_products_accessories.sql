-- Kompor dan regulator bukan tabung, jadi ukuran kg tidak berlaku.
-- size_kg NULL menandai produk aksesoris; tabung tetap wajib > 0.
ALTER TABLE products ALTER COLUMN size_kg DROP NOT NULL;
ALTER TABLE products DROP CONSTRAINT products_size_kg_check;
ALTER TABLE products ADD CONSTRAINT products_size_kg_check CHECK (size_kg IS NULL OR size_kg > 0);
