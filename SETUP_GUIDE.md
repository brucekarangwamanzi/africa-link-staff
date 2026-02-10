# Setup Guide - Africa Link Cargo Staff App

## No Default Credentials

This application **does not** come with pre-configured login credentials. You need to set up the database and create your first admin user.

## Step-by-Step Setup

### 1. Set Up PostgreSQL Database

Create a PostgreSQL database:

```bash
# Using psql
createdb africa_link_cargo

# Or using PostgreSQL command line
psql -U postgres
CREATE DATABASE africa_link_cargo;
```

### 2. Configure Environment Variables

Create a `.env` file in the `backend` folder:

```bash
cd "/home/kmbruce/STAFF APP/backend"
touch .env
```

Add the following to `backend/.env`:

```env
# Database Configuration
DATABASE_URL=postgresql://your_username:your_password@localhost:5432/africa_link_cargo

# JWT Secret (change this to a random string)
JWT_SECRET=your-secret-key-change-this-in-production

# Server Port
PORT=5000
```

**Replace** `your_username` and `your_password` with your PostgreSQL credentials.

### 3. Run Database Migrations

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
```

This will create all necessary tables, roles, and the Green Road Motors company.

### 4. Create Your First Admin User

Run the admin seeder script:

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run seed:admin
```

This will create a Super Admin user with the following **default credentials**:

```
📧 Email: admin@greenroadmotors.com
🔑 Password: admin123
```

**⚠️ IMPORTANT:** Change this password immediately after your first login!

### 5. Start the Application

The servers should already be running. If not:

**Backend:**
```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run dev
```

**Frontend:**
```bash
cd "/home/kmbruce/STAFF APP/frontend"
npm run dev
```

### 6. Login

Open your browser and go to: **http://localhost:3000**

Use the credentials from step 4 to login.

---

## Default Credentials Summary

After running `npm run seed:admin`:

| Field | Value |
|-------|-------|
| **Email** | admin@greenroadmotors.com |
| **Password** | admin123 |
| **Role** | Super Admin (HQ) |
| **Company** | Green Road Motors |

## Troubleshooting

### "Cannot connect to database"
- Make sure PostgreSQL is running
- Verify your `DATABASE_URL` in `backend/.env`
- Check that the database exists

### "User already exists"
- The admin user has already been created
- If you forgot the password, you can:
  1. Delete the user from the database and run `npm run seed:admin` again
  2. Or manually update the password in the database

### Need to create additional users?
- Login with the admin account
- Navigate to the Users section
- Click "Create User" to add new staff members

---

## Next Steps

After logging in as Super Admin, you can:
1. ✅ Change your password in the user settings
2. ✅ Create additional users with appropriate roles
3. ✅ Set up departments
4. ✅ Start adding vehicles to inventory
5. ✅ Begin tracking sales and logistics

For more information, see the [README.md](README.md)
