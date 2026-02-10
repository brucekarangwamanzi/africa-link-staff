#!/bin/bash

echo "========================================="
echo "Creating Database for Staff App"
echo "========================================="
echo ""
echo "Creating africa_link_cargo database..."
echo "You may be prompted for your sudo password."
echo ""

# Create database as postgres user
sudo -u postgres psql -f "/home/kmbruce/STAFF APP/create-db.sql"

# Grant permissions
sudo -u postgres psql -d africa_link_cargo -f "/home/kmbruce/STAFF APP/grant-permissions.sql"

echo ""
echo "✅ Database created!"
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
echo "Your app is ready!"
echo ""
echo "Login at: http://localhost:3000"
echo "  Email: admin@greenroadmotors.com"
echo "  Password: admin123"
echo ""
echo "Just refresh your browser and login!"
echo ""
