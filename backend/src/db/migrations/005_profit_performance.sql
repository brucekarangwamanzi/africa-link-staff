-- Profit & Performance: cost and stock origin on sales
-- Profit = selling_price - discount - purchase_cost - transport_cost

ALTER TABLE sales_records
  ADD COLUMN IF NOT EXISTS purchase_cost NUMERIC(14, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS transport_cost NUMERIC(14, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stock_origin VARCHAR(50) NULL;

COMMENT ON COLUMN sales_records.purchase_cost IS 'Human-entered purchase cost for profit calculation';
COMMENT ON COLUMN sales_records.transport_cost IS 'Human-entered transport cost for profit calculation';
COMMENT ON COLUMN sales_records.stock_origin IS 'Rwanda Stock or China Stock for performance comparison';
