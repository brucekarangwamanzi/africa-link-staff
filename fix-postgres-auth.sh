#!/bin/bash

echo "========================================="
echo "Fixing PostgreSQL Authentication"
echo "========================================="
echo ""
echo "This will configure PostgreSQL to use 'trust' authentication for local connections."
echo "You will be prompted for your sudo password."
echo ""

# Find PostgreSQL version
PG_VERSION=$(ls /etc/postgresql/ | head -1)
PG_HBA="/etc/postgresql/$PG_VERSION/main/pg_hba.conf"

echo "PostgreSQL version: $PG_VERSION"
echo "Config file: $PG_HBA"
echo ""

# Backup the original file
echo "Creating backup..."
sudo cp "$PG_HBA" "$PG_HBA.backup.$(date +%Y%m%d_%H%M%S)"

# Update pg_hba.conf to use trust for local connections
echo "Updating authentication method..."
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

echo "✅ Configuration updated"
echo ""

# Restart PostgreSQL
echo "Restarting PostgreSQL..."
sudo systemctl restart postgresql

if [ $? -eq 0 ]; then
    echo "✅ PostgreSQL restarted successfully"
else
    echo "❌ Failed to restart PostgreSQL"
    exit 1
fi

echo ""
echo "========================================="
echo "✅ Authentication Fixed!"
echo "========================================="
echo ""
echo "PostgreSQL is now configured to use 'trust' authentication for local connections."
echo "This means no password is required for local database connections."
echo ""
