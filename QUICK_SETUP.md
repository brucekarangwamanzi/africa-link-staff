# Quick Setup Guide - Staff App

## Database Setup (Run these commands)

Open a terminal and run these commands one by one:

### Step 1: Create the database and set up permissions

```bash
# Switch to postgres user and run SQL commands
sudo -u postgres psql << 'EOF'
-- Create the database
CREATE DATABASE africa_link_cargo;

-- Grant kmbruce user permission to use it
GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;

-- Connect to the new database
\c africa_link_cargo

-- Grant schema permissions
GRANT ALL ON SCHEMA public TO kmbruce;
EOF
```

### Step 2: Update the backend .env file

The .env file has been created at: `/home/kmbruce/STAFF APP/backend/.env`

It should contain:
```
DATABASE_URL=postgresql://kmbruce@localhost:5432/africa_link_cargo
JWT_SECRET=staff-app-secret-key-2026
PORT=5000
```

### Step 3: Run database migrations

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
```

### Step 4: Create the admin user

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run seed:admin
```

### Step 5: Restart the backend server

The backend should automatically restart (it's running with --watch), but if you need to manually restart:
- Go to the terminal running the backend
- Press Ctrl+C
- Run: `npm run dev`

## Login Credentials

After completing the setup, login with:

```
📧 Email: admin@greenroadmotors.com
🔑 Password: admin123
```

Access the app at: **http://localhost:3000**

## Troubleshooting

### If `sudo -u postgres` asks for a password:
You need to enter your sudo password (kmbruce's password), not the postgres password.

### If migrations fail:
Make sure the database was created successfully. You can check with:
```bash
sudo -u postgres psql -c "\l" | grep africa_link_cargo
```

### If you need to reset everything:
```bash
# Drop and recreate the database
sudo -u postgres psql -c "DROP DATABASE IF EXISTS africa_link_cargo;"
sudo -u postgres psql -c "CREATE DATABASE africa_link_cargo;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;"
sudo -u postgres psql -d africa_link_cargo -c "GRANT ALL ON SCHEMA public TO kmbruce;"

# Then run migrations and seed again
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
npm run seed:admin
```
