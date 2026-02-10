import bcrypt from 'bcryptjs';
import pool from './pool.js';

/**
 * Creates a Super Admin user for initial setup
 * Usage: node src/db/seed-admin.js
 */

async function seedAdmin() {
  try {
    // Default credentials
    const name = 'Super Admin';
    const email = 'admin@greenroadmotors.com';
    const password = 'admin123';
    const role_id = 1; // Super Admin (HQ)
    const assigned_country = 'Rwanda';
    const company_id = 'a0000000-0000-0000-0000-000000000001'; // Green Road Motors

    console.log('🔐 Creating initial Super Admin user...');
    console.log('-----------------------------------');

    // Check if user already exists
    const existing = await pool.query(
      'SELECT id, email FROM users WHERE company_id = $1 AND email = $2',
      [company_id, email]
    );

    if (existing.rows.length > 0) {
      console.log('⚠️  User already exists!');
      console.log(`Email: ${email}`);
      console.log('\nIf you forgot your password, you can manually update it in the database.');
      process.exit(0);
    }

    // Hash the password
    const password_hash = await bcrypt.hash(password, 10);

    // Create the admin user
    const result = await pool.query(
      `INSERT INTO users (company_id, name, email, password_hash, role_id, assigned_country)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, role_id, assigned_country`,
      [company_id, name, email, password_hash, role_id, assigned_country]
    );

    const user = result.rows[0];

    console.log('✅ Super Admin user created successfully!');
    console.log('-----------------------------------');
    console.log('Login Credentials:');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Password: ${password}`);
    console.log(`🌍 Country: ${assigned_country}`);
    console.log(`👤 Role: Super Admin (HQ)`);
    console.log('-----------------------------------');
    console.log('\n⚠️  IMPORTANT: Change this password after first login!');
    console.log('\nYou can now login at: http://localhost:3000');

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    
    if (error.message.includes('does not exist')) {
      console.log('\n💡 Tip: Make sure you have run the migrations first:');
      console.log('   npm run migrate');
    }
    
    if (error.message.includes('connect')) {
      console.log('\n💡 Tip: Make sure your DATABASE_URL is set in backend/.env');
      console.log('   Example: DATABASE_URL=postgresql://user:password@localhost:5432/database_name');
    }
    
    process.exit(1);
  }
}

seedAdmin();
