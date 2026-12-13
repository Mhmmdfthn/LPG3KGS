CREATE TABLE cart_items (
  retailer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (retailer_id, product_id)
);
CREATE INDEX cart_items_retailer_idx ON cart_items(retailer_id, updated_at, product_id);

