#!/bin/bash

echo "========================================="
echo "Creating Database for Staff App"
echo "========================================="
echo ""
echo "This will create the 'africa_link_cargo' database."
echo "You will be prompted for your sudo password."
echo ""

# Create database as postgres user
sudo -u postgres psql << 'EOF'
-- Create database if it doesn't exist
SELECT 'CREATE DATABASE africa_link_cargo'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'africa_link_cargo')\gexec

-- Grant permissions to kmbruce
GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;
EOF

# Grant schema permissions
sudo -u postgres psql -d africa_link_cargo << 'EOF'
GRANT ALL ON SCHEMA public TO kmbruce;
GRANT CREATE ON SCHEMA public TO kmbruce;
EOF

echo ""
echo "✅ Database created successfully!"
echo ""
echo "Now running migrations..."
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate

echo ""
echo "Creating admin user..."
npm run seed:admin

echo ""
echo "========================================="
echo "✅ Setup Complete!"
echo "========================================="
echo ""
echo "You can now login at: http://localhost:3000"
echo "Email: admin@greenroadmotors.com"
echo "Password: admin123"
echo ""
