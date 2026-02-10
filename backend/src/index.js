import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import { authenticateToken } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import rolesRoutes from './routes/roles.js';
import vehiclesRoutes from './routes/vehicles.js';
import salesRoutes from './routes/sales.js';
import logisticsRoutes from './routes/logistics.js';
import dashboardRoutes from './routes/dashboard.js';
import collaborationRoutes from './routes/collaboration.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Public routes (no authentication required)
app.use('/api/auth', authRoutes);
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// All other routes require authentication
app.use(authenticateToken);
app.use('/api/roles', rolesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/logistics', logisticsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/collaboration', collaborationRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
