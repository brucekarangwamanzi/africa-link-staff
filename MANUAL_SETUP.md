# Manual Setup Instructions

If the automated `setup.sh` script doesn't work, follow these manual steps:

## Step 1: Create the Database

Run each command separately in your terminal:

```bash
# Create the database
sudo -u postgres psql -c "CREATE DATABASE africa_link_cargo;"

# Grant permissions to your user
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;"

# Grant schema permissions
sudo -u postgres psql -d africa_link_cargo -c "GRANT ALL ON SCHEMA public TO kmbruce;"
sudo -u postgres psql -d africa_link_cargo -c "GRANT CREATE ON SCHEMA public TO kmbruce;"
```

## Step 2: Verify Database Connection

```bash
psql -U kmbruce -d africa_link_cargo -c "SELECT current_database(), current_user;"
```

You should see:
```
 current_database  | current_user 
-------------------+--------------
 africa_link_cargo | kmbruce
```

## Step 3: Run Migrations

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
```

Expected output:
```
Ran migration: 001_initial.sql
Ran migration: 002_vehicles.sql
Ran migration: 003_sales_logistics.sql
...
```

## Step 4: Create Admin User

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run seed:admin
```

Expected output:
```
✅ Super Admin user created successfully!
-----------------------------------
Login Credentials:
📧 Email: admin@greenroadmotors.com
🔑 Password: admin123
🌍 Country: Rwanda
👤 Role: Super Admin (HQ)
-----------------------------------
```

## Step 5: Test Login

1. Open your browser: http://localhost:3000
2. Enter:
   - Email: `admin@greenroadmotors.com`
   - Password: `admin123`
3. Click "Sign in"

## Troubleshooting

### Error: "database already exists"
If the database already exists, you can either:
1. Use it as is and skip to Step 3
2. Delete and recreate it:
   ```bash
   sudo -u postgres psql -c "DROP DATABASE africa_link_cargo;"
   sudo -u postgres psql -c "CREATE DATABASE africa_link_cargo;"
   sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE africa_link_cargo TO kmbruce;"
   ```

### Error: "User already exists"
The admin user was already created. Try logging in with:
- Email: `admin@greenroadmotors.com`
- Password: `admin123`

If you forgot the password, you can delete the user and recreate:
```bash
psql -U kmbruce -d africa_link_cargo -c "DELETE FROM users WHERE email = 'admin@greenroadmotors.com';"
cd "/home/kmbruce/STAFF APP/backend"
npm run seed:admin
```

### Error: "SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string"
This error is fixed! The `.env` file has been updated to use peer authentication (no password needed) for the kmbruce user. If you still see this error, make sure your `.env` file contains:
```
DATABASE_URL=postgresql://kmbruce@localhost:5432/africa_link_cargo
```

### Backend not restarting?
The backend runs with `--watch` so it should auto-restart. If changes aren't applying:
1. Find the terminal running the backend
2. Press Ctrl+C to stop it
3. Run: `npm run dev`

### Invalid credentials when logging in?
Make sure:
1. The migrations ran successfully (check terminal output)
2. The admin user was created (check seed:admin output)
3. You're using the correct credentials:
   - Email: `admin@greenroadmotors.com`
   - Password: `admin123`
