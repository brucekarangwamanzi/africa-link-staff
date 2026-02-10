import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import AppShell from './components/AppShell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import VehicleStock from './pages/VehicleStock';
import AddVehicle from './pages/AddVehicle';
import VehicleDetail from './pages/VehicleDetail';
import SalesTracking from './pages/SalesTracking';
import LogisticsTracking from './pages/LogisticsTracking';
import CollaborationBoard from './pages/CollaborationBoard';
import ProfitPerformance from './pages/ProfitPerformance';
import Users from './pages/Users';
import CreateUser from './pages/CreateUser';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="vehicles" element={<VehicleStock />} />
            <Route path="vehicles/add" element={<AddVehicle />} />
            <Route path="vehicles/:id" element={<VehicleDetail />} />
            <Route path="sales" element={<SalesTracking />} />
            <Route path="logistics" element={<LogisticsTracking />} />
            <Route path="profit-performance" element={<ProfitPerformance />} />
            <Route path="collaboration" element={<CollaborationBoard />} />
            <Route path="users" element={<AdminRoute><Users /></AdminRoute>} />
            <Route path="users/new" element={<AdminRoute><CreateUser /></AdminRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
