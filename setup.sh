#!/bin/bash

# Staff App - Automated Setup Script
# This script will set up the database and create the admin user

set -e  # Exit on any error

echo "========================================="
echo "Staff App - Automated Setup"
echo "========================================="
echo ""

# Check if running as kmbruce or with sudo available
if [ "$EUID" -ne 0 ] && ! sudo -n true 2>/dev/null; then
    echo "This script needs sudo access. You may be prompted for your password."
    echo ""
fi

# Step 1: Create database
echo "Step 1: Creating database..."
sudo -u postgres psql << 'EOF'
-- Drop existing database if you want a fresh start (commented out for safety)
-- DROP DATABASE IF EXISTS africa_link_cargo;

-- Create database
CREATE DATABASE africa_link_cargo;

-- Grant permissions to kmbruce
GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;
EOF

echo "Granting schema permissions..."
sudo -u postgres psql -d africa_link_cargo << 'EOF'
GRANT ALL ON SCHEMA public TO kmbruce;
GRANT CREATE ON SCHEMA public TO kmbruce;
EOF

echo "✅ Database created and configured"
echo ""

# Step 2: Run migrations
echo "Step 2: Running database migrations..."
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
echo "✅ Migrations completed"
echo ""

# Step 3: Create admin user
echo "Step 3: Creating admin user..."
npm run seed:admin
echo ""

echo "========================================="
echo "✅ Setup Complete!"
echo "========================================="
echo ""
echo "Login credentials:"
echo "  📧 Email: admin@greenroadmotors.com"
echo "  🔑 Password: admin123"
echo ""
echo "Access the app at: http://localhost:3000"
echo ""
echo "⚠️  IMPORTANT: Change the admin password after your first login!"
echo ""
