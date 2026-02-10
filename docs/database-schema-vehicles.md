# Database Schema: Vehicle Inventory

PostgreSQL table for vehicles.

## Location Separation

Stock is separated by physical location via the `current_location` field:

- **Rwanda Stock**
- **China Stock**
- **In Transit**

## Vehicle Profile Fields

| Field               | Type     | Description                    |
|---------------------|----------|--------------------------------|
| VIN/Stock ID        | Required | Unique per company             |
| Make                | Required |                                |
| Model               | Required |                                |
| Year                | Required |                                |
| Fuel/Battery Type   | Required |                                |
| Mileage             | Optional |                                |
| Condition Grade     | Optional |                                |
| Photos & Videos     | Optional | Stored as array of URLs         |
| Current Location    | Required | Rwanda Stock / China Stock / In Transit |
| Availability Status | Required | See status flow below          |

## Status Flow

Defined as:

**Added** → **In Stock** → **Reserved** → **Sold** → **Delivered**

- **Added**: Vehicle record created.
- **In Stock**: Available at the given location.
- **Reserved**: Held for a customer/deal.
- **Sold**: Sale completed.
- **Delivered**: Handed over to customer.

## Implementation

- Migration: `backend/src/db/migrations/002_vehicles.sql`
- Enums: `vehicle_stock_location`, `vehicle_availability_status`
- Table: `vehicles` (with `company_id` for multi-tenant)
