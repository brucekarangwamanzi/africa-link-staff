-- Sales & Logistics (manual inputs only)
-- Sales: vehicle, sales staff, price, discount, date, payment status
-- Logistics: movement stage, document paths, arrival status

-- Payment status for sales
CREATE TYPE payment_status AS ENUM (
  'Pending',
  'Completed'
);

-- Sales records
CREATE TABLE IF NOT EXISTS sales_records (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id        UUID NOT NULL REFERENCES companies(id),
  vehicle_id        UUID NOT NULL REFERENCES vehicles(id),
  sales_staff_id    UUID NOT NULL REFERENCES users(id),
  selling_price     NUMERIC(14, 2) NOT NULL,
  discount          NUMERIC(14, 2) DEFAULT 0,
  sale_date         DATE NOT NULL,
  payment_status    payment_status NOT NULL DEFAULT 'Pending',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT selling_price_positive CHECK (selling_price >= 0),
  CONSTRAINT discount_non_negative CHECK (discount >= 0)
);

CREATE INDEX IF NOT EXISTS idx_sales_records_company ON sales_records(company_id);
CREATE INDEX IF NOT EXISTS idx_sales_records_vehicle ON sales_records(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_sales_records_staff ON sales_records(sales_staff_id);
CREATE INDEX IF NOT EXISTS idx_sales_records_date ON sales_records(sale_date);
CREATE INDEX IF NOT EXISTS idx_sales_records_payment ON sales_records(payment_status);

COMMENT ON TABLE sales_records IS 'Sales records: vehicle, sales staff, price, discount, date, payment status. All manual input.';

-- Movement stage for logistics (China -> In Transit -> Rwanda)
CREATE TYPE logistics_movement_stage AS ENUM (
  'China',
  'In Transit',
  'Rwanda'
);

-- Arrival status for logistics
CREATE TYPE arrival_status AS ENUM (
  'Pending',
  'Arrived'
);

-- Logistics tracking per vehicle
CREATE TABLE IF NOT EXISTS logistics_tracking (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id              UUID NOT NULL REFERENCES companies(id),
  vehicle_id              UUID NOT NULL REFERENCES vehicles(id),
  movement_stage          logistics_movement_stage NOT NULL DEFAULT 'China',
  shipping_document_paths TEXT[] DEFAULT '{}',
  arrival_document_paths  TEXT[] DEFAULT '{}',
  arrival_status          arrival_status NOT NULL DEFAULT 'Pending',
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(company_id, vehicle_id)
);

CREATE INDEX IF NOT EXISTS idx_logistics_tracking_company ON logistics_tracking(company_id);
CREATE INDEX IF NOT EXISTS idx_logistics_tracking_vehicle ON logistics_tracking(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_logistics_tracking_stage ON logistics_tracking(movement_stage);
CREATE INDEX IF NOT EXISTS idx_logistics_tracking_arrival ON logistics_tracking(arrival_status);

COMMENT ON TABLE logistics_tracking IS 'Logistics: vehicle movement (China -> In Transit -> Rwanda), shipping/arrival document paths, arrival status. All manual input.';
