-- China flow statuses: China Stock -> Pre-Order -> Purchased -> In Transit -> (then location Rwanda Stock + In Stock)
ALTER TYPE vehicle_availability_status ADD VALUE 'China Stock';
ALTER TYPE vehicle_availability_status ADD VALUE 'Pre-Order';
ALTER TYPE vehicle_availability_status ADD VALUE 'Purchased';
ALTER TYPE vehicle_availability_status ADD VALUE 'In Transit';
