-- Vehicle inventory: location separation and status flow
-- Location: Rwanda Stock, China Stock, In Transit
-- Status flow: Added -> In Stock -> Reserved -> Sold -> Delivered

CREATE TYPE vehicle_stock_location AS ENUM (
  'Rwanda Stock',
  'China Stock',
  'In Transit'
);

CREATE TYPE vehicle_availability_status AS ENUM (
  'Added',
  'In Stock',
  'Reserved',
  'Sold',
  'Delivered'
);

CREATE TABLE IF NOT EXISTS vehicles (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id          UUID NOT NULL REFERENCES companies(id),

  vin_or_stock_id     VARCHAR(100) NOT NULL,
  make                VARCHAR(100) NOT NULL,
  model               VARCHAR(100) NOT NULL,
  year                SMALLINT NOT NULL,
  fuel_battery_type   VARCHAR(100) NOT NULL,
  mileage             INTEGER,
  condition_grade     VARCHAR(50),
  photos_videos_urls  TEXT[] DEFAULT '{}',
  current_location    vehicle_stock_location NOT NULL,
  availability_status vehicle_availability_status NOT NULL DEFAULT 'Added',

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(company_id, vin_or_stock_id),
  CONSTRAINT year_reasonable CHECK (year >= 1900 AND year <= 2100),
  CONSTRAINT mileage_non_negative CHECK (mileage IS NULL OR mileage >= 0)
);

CREATE INDEX IF NOT EXISTS idx_vehicles_company ON vehicles(company_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_location ON vehicles(current_location);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(availability_status);
CREATE INDEX IF NOT EXISTS idx_vehicles_vin ON vehicles(vin_or_stock_id);

COMMENT ON TABLE vehicles IS 'Vehicle inventory with location (Rwanda Stock, China Stock, In Transit) and status flow: Added -> In Stock -> Reserved -> Sold -> Delivered';
