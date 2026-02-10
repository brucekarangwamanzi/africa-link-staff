import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './CollaborationBoard.module.css';

const POST_TYPES = [
  { value: 'challenge', label: 'Challenge' },
  { value: 'help_request', label: 'Help request' },
  { value: 'update', label: 'Update' },
  { value: 'announcement', label: 'Announcement' },
];

export default function CollaborationBoard() {
  const { user, token } = useAuth();
  const [posts, setPosts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');

  const [form, setForm] = useState({
    type: 'update',
    title: '',
    body: '',
    visibility: 'all',
    department_ids: [],
  });
  const [mediaFiles, setMediaFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchPosts = useCallback(() => {
    if (!token) return Promise.resolve();
    return fetch('/api/collaboration/posts', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed to load posts'))))
      .then(setPosts)
      .catch((e) => setError(e.message));
  }, [token]);

  const fetchDepartments = useCallback(() => {
    if (!token) return Promise.resolve();
    return fetch('/api/collaboration/departments', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed to load departments'))))
      .then(setDepartments);
  }, [token]);

  const fetchNotifications = useCallback(() => {
    if (!token) return Promise.resolve();
    return fetch('/api/collaboration/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setNotifications)
      .catch(() => {});
  }, [token]);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([fetchPosts(), fetchDepartments(), fetchNotifications()])
      .finally(() => setLoading(false));
  }, [fetchPosts, fetchDepartments, fetchNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSubmitting(true);
    
    if (form.visibility === 'departments' && form.department_ids.length === 0) {
      setError('Select at least one department when visibility is "Selected departments".');
      setSubmitting(false);
      return;
    }
    
    const formData = new FormData();
    formData.append('type', form.type);
    if (form.title.trim()) {
      formData.append('title', form.title.trim());
    }
    formData.append('body', form.body.trim());
    formData.append('visibility', form.visibility);
    
    if (form.visibility === 'departments') {
      formData.append('department_ids', JSON.stringify(form.department_ids));
    }
    
    // Append media files
    mediaFiles.forEach((file) => {
      formData.append('media', file);
    });
    
    try {
      const r = await fetch('/api/collaboration/posts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      if (!r.ok) {
        const data = await r.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to create post');
      }
      setForm({ type: 'update', title: '', body: '', visibility: 'all', department_ids: [] });
      setMediaFiles([]);
      await fetchPosts();
      await fetchNotifications();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleDepartment = (id) => {
    setForm((prev) => ({
      ...prev,
      department_ids: prev.department_ids.includes(id)
        ? prev.department_ids.filter((d) => d !== id)
        : [...prev.department_ids, id],
    }));
  };

  const markRead = async (notificationId) => {
    if (!token) return;
    const r = await fetch(`/api/collaboration/notifications/${notificationId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (r.ok) fetchNotifications();
  };

  const filteredPosts = typeFilter
    ? posts.filter((p) => p.type === typeFilter)
    : posts;

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  };

  if (loading) {
    return (
      <div>
        <h1 className={styles.pageTitle}>Internal Collaboration Board</h1>
        <p className={styles.subtitle}>Loading…</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className={styles.pageTitle}>Internal Collaboration Board</h1>
      <p className={styles.subtitle}>
        Post challenges, help requests, updates, or announcements. Text-based updates only.
      </p>

      {error && <div className={styles.error}>{error}</div>}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>New post</h2>
        <form onSubmit={handleSubmit}>
          <div className={styles.formRow}>
            <label>Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            >
              {POST_TYPES.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label>Title (optional)</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Short title"
              maxLength={255}
            />
          </div>
          <div className={styles.formRow}>
            <label>Content</label>
            <textarea
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              placeholder="Write your update…"
              required
            />
          </div>
          <div className={styles.formRow}>
            <label>Photos / Videos (optional, max 5 files)</label>
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files).slice(0, 5);
                setMediaFiles(files);
              }}
            />
            {mediaFiles.length > 0 && (
              <div className={styles.fileList}>
                {mediaFiles.map((file, idx) => (
                  <div key={idx} className={styles.fileName}>
                    {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className={styles.formRow}>
            <label>Visible to</label>
            <div className={styles.visibilityOption}>
              <label>
                <input
                  type="radio"
                  name="visibility"
                  checked={form.visibility === 'all'}
                  onChange={() => setForm((f) => ({ ...f, visibility: 'all' }))}
                />
                All staff
              </label>
            </div>
            <div className={styles.visibilityOption}>
              <label>
                <input
                  type="radio"
                  name="visibility"
                  checked={form.visibility === 'departments'}
                  onChange={() => setForm((f) => ({ ...f, visibility: 'departments' }))}
                />
                Selected departments only
              </label>
            </div>
            {form.visibility === 'departments' && (
              <div className={styles.departmentList}>
                {departments.map((d) => (
                  <label key={d.id}>
                    <input
                      type="checkbox"
                      checked={form.department_ids.includes(d.id)}
                      onChange={() => toggleDepartment(d.id)}
                    />
                    {d.name}
                  </label>
                ))}
                {departments.length === 0 && (
                  <span className={styles.empty}>No departments defined.</span>
                )}
              </div>
            )}
          </div>
          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? 'Posting…' : 'Post'}
          </button>
        </form>
      </section>

      <section className={styles.section}>
        <div className={styles.filter}>
          <label>
            Filter by type:{' '}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All</option>
              {POST_TYPES.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>
        <h2 className={styles.sectionTitle}>Posts</h2>
        {filteredPosts.length === 0 ? (
          <p className={styles.empty}>No posts yet. Create one above.</p>
        ) : (
          <ul className={styles.postList}>
            {filteredPosts.map((post) => (
              <li key={post.id} className={styles.postCard}>
                <div className={styles.postMeta}>
                  <span className={`${styles.postType} ${styles[post.type]}`}>
                    {POST_TYPES.find((t) => t.value === post.type)?.label ?? post.type}
                  </span>
                  {post.author_name} · {formatDate(post.created_at)}
                  {post.visibility === 'departments' && (
                    <span> · Selected departments</span>
                  )}
                </div>
                {post.title && <div className={styles.postTitle}>{post.title}</div>}
                <div className={styles.postBody}>{post.body}</div>
                {post.media_paths && post.media_paths.length > 0 && (
                  <div className={styles.postMedia}>
                    {post.media_paths.map((path, idx) => {
                      const isVideo = /\.(mp4|mov|avi)$/i.test(path);
                      return isVideo ? (
                        <video key={idx} controls className={styles.mediaItem}>
                          <source src={path} />
                          Your browser does not support video playback.
                        </video>
                      ) : (
                        <img key={idx} src={path} alt={`Media ${idx + 1}`} className={styles.mediaItem} />
                      );
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.notificationsBlock}>
        <h3>Notifications</h3>
        {notifications.length === 0 ? (
          <p className={styles.empty}>No notifications.</p>
        ) : (
          <ul className={styles.notificationList}>
            {notifications.slice(0, 20).map((n) => (
              <li
                key={n.id}
                className={`${styles.notificationItem} ${!n.read_at ? styles.unread : ''}`}
              >
                <span>
                  New collaboration post
                  {!n.read_at && (
                    <button
                      type="button"
                      className={styles.markReadBtn}
                      onClick={() => markRead(n.id)}
                    >
                      Mark read
                    </button>
                  )}
                </span>
                <span className={styles.empty}>{formatDate(n.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
