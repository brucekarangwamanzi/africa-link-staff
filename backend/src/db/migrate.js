import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import pool from './pool.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(__dirname, 'migrations');

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        name TEXT PRIMARY KEY,
        run_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const files = ['001_initial.sql', '002_vehicles.sql', '003_sales_logistics.sql', '004_vehicle_china_status.sql', '005_profit_performance.sql', '006_collaboration.sql', '007_security_audit.sql', '008_collaboration_media.sql'];
    for (const file of files) {
      const result = await client.query('SELECT 1 FROM _migrations WHERE name = $1', [file]);
      if (result.rows.length) continue;
      const sql = readFileSync(join(migrationsDir, file), 'utf8');
      await client.query(sql);
      await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
      console.log('Ran migration:', file);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});
