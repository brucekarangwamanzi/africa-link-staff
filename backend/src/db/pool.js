import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Parse the DATABASE_URL to extract connection details
const dbUrl = new URL(process.env.DATABASE_URL);

// Use Unix socket connection for local PostgreSQL to avoid password authentication
const connectionConfig = {
  host: '/var/run/postgresql',  // Use Unix socket instead of localhost
  database: dbUrl.pathname.slice(1),
  user: dbUrl.username,
};

const pool = new Pool(connectionConfig);

// Test the connection
pool.on('connect', () => {
  console.log('Database connected successfully');
});

pool.on('error', (err) => {
  console.error('Database connection error:', err.message);
});

export default pool;
