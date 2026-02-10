# Setup Your Staff App - RUN THIS

## One Command Setup

Open a NEW terminal (not in Cursor) and run this single command:

```bash
bash "/home/kmbruce/STAFF APP/setup.sh"
```

When prompted, enter your sudo password (your user password for kmbruce).

That's it! The script will:
1. Create the database
2. Run migrations
3. Create the admin user

## After Setup - Login Information

Once the setup completes, go to: **http://localhost:3000**

Login with:
- **Email:** `admin@greenroadmotors.com`
- **Password:** `admin123`

## Already have the database setup?

If you already ran the database setup, just run these:

```bash
cd "/home/kmbruce/STAFF APP/backend"
npm run migrate
npm run seed:admin
```

## The backend and frontend servers are already running:
- Backend: http://localhost:5000
- Frontend: http://localhost:3000

Just set up the database and you're ready to go!
