import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Users() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [assignableRoles, setAssignableRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ role_id: '', assigned_country: '' });
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch('/api/users', { headers }).then((r) => (r.ok ? r.json() : Promise.reject(r))),
      fetch('/api/roles/assignable', { headers }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([userList, roles]) => {
        setUsers(userList);
        setAssignableRoles(roles);
      })
      .catch((e) => setError(e.status ? `Error ${e.status}` : e.message))
      .finally(() => setLoading(false));
  }, [token]);

  const canEditUser = (u) => assignableRoles.some((r) => r.id === u.role_id);

  const startEdit = (u) => {
    if (!canEditUser(u)) return;
    setEditingId(u.id);
    setEditForm({ role_id: u.role_id, assigned_country: u.assigned_country || '' });
    setSaveError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setSaveError(null);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: name === 'role_id' ? (value === '' ? '' : Number(value)) : value,
    }));
  };

  const saveEdit = () => {
    if (editingId == null) return;
    setSaveError(null);
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    fetch(`/api/users/${editingId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        role_id: editForm.role_id,
        assigned_country: editForm.assigned_country,
      }),
    })
      .then((r) => {
        if (!r.ok) return r.json().then((d) => Promise.reject(new Error(d.error || r.statusText)));
        return r.json();
      })
      .then(() => {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editingId
              ? { ...u, role_id: editForm.role_id, assigned_country: editForm.assigned_country, role_name: assignableRoles.find((r) => r.id === editForm.role_id)?.name ?? u.role_name }
              : u
          )
        );
        setEditingId(null);
      })
      .catch((err) => setSaveError(err.message));
  };

  if (loading) return <p>Loading users…</p>;
  if (error) return <p style={{ color: '#c00' }}>{error}</p>;

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 8 }}>
        <h1 style={{ margin: 0 }}>User Management</h1>
        <Link
          to="/users/new"
          style={{ padding: '10px 20px', background: '#1a1a1a', color: '#fff', border: 'none', textDecoration: 'none' }}
        >
          Create user
        </Link>
      </div>
      <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse', background: '#fff', border: '1px solid #ccc' }}>
        <thead>
          <tr style={{ background: '#1a1a1a', color: '#fff' }}>
            <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #333' }}>Name</th>
            <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #333' }}>Email</th>
            <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #333' }}>Role</th>
            <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #333' }}>Assigned Country</th>
            <th style={{ padding: '10px', textAlign: 'left', border: '1px solid #333' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '10px', border: '1px solid #eee' }}>{u.name}</td>
              <td style={{ padding: '10px', border: '1px solid #eee' }}>{u.email}</td>
              {editingId === u.id ? (
                <>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>
                    <select
                      name="role_id"
                      value={editForm.role_id}
                      onChange={handleEditChange}
                      style={{ padding: '6px 8px', width: '100%', border: '2px solid #1a1a1a' }}
                    >
                      {assignableRoles.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>
                    <input
                      name="assigned_country"
                      value={editForm.assigned_country}
                      onChange={handleEditChange}
                      style={{ padding: '6px 8px', width: '100%', border: '2px solid #1a1a1a' }}
                    />
                  </td>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>
                    {saveError && <span style={{ color: '#c00', marginRight: 8 }}>{saveError}</span>}
                    <button
                      type="button"
                      onClick={saveEdit}
                      style={{ padding: '6px 12px', marginRight: 8, background: '#1a1a1a', color: '#fff', border: 'none' }}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      style={{ padding: '6px 12px', background: '#fff', color: '#1a1a1a', border: '2px solid #1a1a1a' }}
                    >
                      Cancel
                    </button>
                  </td>
                </>
              ) : (
                <>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>{u.role_name}</td>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>{u.assigned_country}</td>
                  <td style={{ padding: '10px', border: '1px solid #eee' }}>
                    {canEditUser(u) ? (
                      <button
                        type="button"
                        onClick={() => startEdit(u)}
                        style={{ padding: '6px 12px', background: '#fff', color: '#1a1a1a', border: '2px solid #1a1a1a' }}
                      >
                        Edit
                      </button>
                    ) : (
                      <span style={{ color: '#666' }}>—</span>
                    )}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {users.length === 0 && <p>No users yet.</p>}
    </div>
  );
}
