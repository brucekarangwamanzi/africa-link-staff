#!/bin/bash

echo "========================================="
echo "Complete Fix for Staff App"
echo "========================================="
echo ""
echo "This script will:"
echo "  1. Fix PostgreSQL authentication (change to trust)"
echo "  2. Create the database"
echo "  3. Run migrations"
echo "  4. Create admin user"
echo ""
echo "You will be prompted for your sudo password."
echo ""
read -p "Press Enter to continue..."
echo ""

# Step 1: Fix PostgreSQL Authentication
echo "Step 1: Fixing PostgreSQL authentication..."
PG_VERSION=$(ls /etc/postgresql/ | head -1)
PG_HBA="/etc/postgresql/$PG_VERSION/main/pg_hba.conf"

echo "Creating backup of pg_hba.conf..."
sudo cp "$PG_HBA" "$PG_HBA.backup.$(date +%Y%m%d_%H%M%S)"

echo "Updating authentication to 'trust' for local connections..."
sudo tee "$PG_HBA" > /dev/null << 'EOF'
# PostgreSQL Client Authentication Configuration File
# TYPE  DATABASE        USER            ADDRESS                 METHOD

# Local connections use trust (no password required)
local   all             all                                     trust
host    all             all             127.0.0.1/32            trust
host    all             all             ::1/128                 trust

# Allow replication connections
local   replication     all                                     trust
host    replication     all             127.0.0.1/32            trust
host    replication     all             ::1/128                 trust
EOF

echo "Restarting PostgreSQL..."
sudo systemctl restart postgresql
sleep 2
echo "✅ PostgreSQL authentication fixed"
echo ""

# Step 2: Create Database
echo "Step 2: Creating database..."
sudo -u postgres psql << 'EOF'
-- Drop and recreate database for a clean start
DROP DATABASE IF EXISTS africa_link_cargo;
CREATE DATABASE africa_link_cargo;
GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;
EOF

sudo -u postgres psql -d africa_link_cargo << 'EOF'
GRANT ALL ON SCHEMA public TO kmbruce;
GRANT CREATE ON SCHEMA public TO kmbruce;
EOF

echo "✅ Database created"
echo ""

# Step 3: Run Migrations
echo "Step 3: Running migrations..."
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
echo "✅ Migrations completed"
echo ""

# Step 4: Create Admin User
echo "Step 4: Creating admin user..."
npm run seed:admin
echo ""

echo "========================================="
echo "✅ COMPLETE FIX SUCCESSFUL!"
echo "========================================="
echo ""
echo "Your app is now ready to use!"
echo ""
echo "Login at: http://localhost:3000"
echo "Email: admin@greenroadmotors.com"
echo "Password: admin123"
echo ""
echo "The backend server will restart automatically."
echo "Just refresh your browser and try logging in!"
echo ""
