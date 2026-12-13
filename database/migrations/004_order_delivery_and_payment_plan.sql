-- Alamat default pengecer untuk mempercepat checkout pengantaran.
ALTER TABLE users
  ADD COLUMN address varchar(500);

-- Metode pengambilan, alamat snapshot pengantaran, catatan, dan rencana bayar.
-- Default PICKUP/TUNAI menjaga seluruh order historis tetap valid.
ALTER TABLE orders
  ADD COLUMN delivery_method text NOT NULL DEFAULT 'PICKUP'
    CHECK (delivery_method IN ('DELIVERY', 'PICKUP')),
  ADD COLUMN delivery_address varchar(500),
  ADD COLUMN delivery_note varchar(500),
  ADD COLUMN preferred_payment_method text NOT NULL DEFAULT 'TUNAI'
    CHECK (preferred_payment_method IN ('TUNAI', 'TRANSFER', 'BON')),
  ADD CONSTRAINT orders_delivery_address_chk CHECK (
    (delivery_method = 'PICKUP' AND delivery_address IS NULL)
    OR (delivery_method = 'DELIVERY' AND delivery_address IS NOT NULL AND char_length(btrim(delivery_address)) >= 5)
  );

CREATE INDEX orders_delivery_method_idx ON orders(delivery_method, created_at);
