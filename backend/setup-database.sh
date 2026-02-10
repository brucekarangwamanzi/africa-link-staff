#!/bin/bash

echo "========================================="
echo "Staff App Database Setup Helper"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}This script will help you set up PostgreSQL for the Staff App${NC}"
echo ""

# Step 1: Check if PostgreSQL is running
echo "Step 1: Checking PostgreSQL service..."
if systemctl is-active --quiet postgresql; then
    echo -e "${GREEN}✓ PostgreSQL is running${NC}"
else
    echo -e "${RED}✗ PostgreSQL is not running${NC}"
    echo "Please start PostgreSQL with: sudo systemctl start postgresql"
    exit 1
fi
echo ""

# Step 2: Create database and user
echo "Step 2: Setting up database and user..."
echo "This will create:"
echo "  - Database: africa_link_cargo"
echo "  - User: staffapp"
echo "  - Password: staffapp123"
echo ""

# Execute as postgres user
sudo -u postgres psql << 'EOF'
-- Create user if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'staffapp') THEN
    CREATE USER staffapp WITH PASSWORD 'staffapp123';
  END IF;
END
$$;

-- Create database if not exists
SELECT 'CREATE DATABASE africa_link_cargo OWNER staffapp'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'africa_link_cargo')\gexec

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO staffapp;

\c africa_link_cargo
GRANT ALL ON SCHEMA public TO staffapp;

EOF

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Database and user created successfully${NC}"
else
    echo -e "${RED}✗ Failed to create database and user${NC}"
    echo "You may need to set this up manually."
    exit 1
fi
echo ""

# Step 3: Create .env file
echo "Step 3: Creating .env file..."
cat > .env << 'EOF'
# Database Configuration
DATABASE_URL=postgresql://staffapp:staffapp123@localhost:5432/africa_link_cargo

# JWT Secret
JWT_SECRET=staff-app-secret-key-2026

# Server Port
PORT=5000
EOF

echo -e "${GREEN}✓ .env file created${NC}"
echo ""

# Step 4: Run migrations
echo "Step 4: Running database migrations..."
npm run migrate

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Migrations completed successfully${NC}"
else
    echo -e "${RED}✗ Migrations failed${NC}"
    exit 1
fi
echo ""

# Step 5: Seed admin user
echo "Step 5: Creating admin user..."
npm run seed:admin

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Admin user created successfully${NC}"
else
    echo -e "${RED}✗ Failed to create admin user${NC}"
    exit 1
fi
echo ""

echo "========================================="
echo -e "${GREEN}Setup Complete!${NC}"
echo "========================================="
echo ""
echo "You can now login with:"
echo "  📧 Email: admin@greenroadmotors.com"
echo "  🔑 Password: admin123"
echo ""
echo "Access the app at: http://localhost:3000"
echo ""
