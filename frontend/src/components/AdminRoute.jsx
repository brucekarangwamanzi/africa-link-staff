import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Role IDs that can access the Admin Panel: Super Admin, Country Admin, HR/Admin */
const ADMIN_ROLE_IDS = [1, 2, 4];

export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        Loading…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!ADMIN_ROLE_IDS.includes(user.role_id)) {
    return (
      <div style={{ padding: 24 }}>
        <p>You do not have access to User Management.</p>
      </div>
    );
  }

  return children;
}
