import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/collaboration'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi/;
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeType = allowedTypes.test(file.mimetype);
    if (mimeType && allowedTypes.test(ext.slice(1))) {
      return cb(null, true);
    }
    cb(new Error('Only images and videos are allowed'));
  },
});

const router = express.Router();
router.use(requireAuth);

const POST_TYPES = ['challenge', 'help_request', 'update', 'announcement'];
const VISIBILITY = ['all', 'departments'];

function getCompanyId(req) {
  return req.user?.company_id || 'a0000000-0000-0000-0000-000000000001';
}

// List departments for the user's company
router.get('/departments', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const r = await pool.query(
      'SELECT id, name FROM departments WHERE company_id = $1 ORDER BY name',
      [companyId]
    );
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List posts visible to the current user (same company; if visibility=departments then user's department must be in post_departments)
router.get('/posts', async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const userDepartmentId = req.user?.department_id || null;

    const r = await pool.query(
      `SELECT p.id, p.author_id, p.type, p.title, p.body, p.visibility, p.media_paths, p.created_at,
              u.name AS author_name
       FROM collaboration_posts p
       JOIN users u ON u.id = p.author_id
       WHERE p.company_id = $1
       ORDER BY p.created_at DESC`,
      [companyId]
    );

    const posts = r.rows;
    if (posts.length === 0) return res.json([]);

    const departmentRows = await pool.query(
      `SELECT post_id, department_id FROM collaboration_post_departments
       WHERE post_id = ANY($1)`,
      [posts.map((p) => p.id)]
    );
    const postDepartments = new Map();
    for (const row of departmentRows.rows) {
      if (!postDepartments.has(row.post_id)) postDepartments.set(row.post_id, []);
      postDepartments.get(row.post_id).push(row.department_id);
    }

    const visible = posts.filter((post) => {
      if (post.visibility === 'all') return true;
      const departmentIds = postDepartments.get(post.id) || [];
      return userDepartmentId && departmentIds.includes(userDepartmentId);
    });

    res.json(visible);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a post and create notifications for eligible users
router.post('/posts', upload.array('media', 5), async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const authorId = req.user?.id;
    const { type, title, body, visibility, department_ids } = req.body;

    if (!POST_TYPES.includes(type)) {
      return res.status(400).json({ error: 'Invalid type. Use: challenge, help_request, update, announcement.' });
    }
    if (!body || typeof body !== 'string' || !body.trim()) {
      return res.status(400).json({ error: 'Body is required.' });
    }
    if (!VISIBILITY.includes(visibility)) {
      return res.status(400).json({ error: 'Invalid visibility. Use: all or departments.' });
    }
    if (visibility === 'departments') {
      const parsedDeptIds = typeof department_ids === 'string' ? JSON.parse(department_ids) : department_ids;
      if (!Array.isArray(parsedDeptIds) || parsedDeptIds.length === 0) {
        return res.status(400).json({ error: 'department_ids (array) is required when visibility is departments.' });
      }
    }

    // Get uploaded file paths
    const mediaPaths = req.files ? req.files.map(f => `/uploads/collaboration/${f.filename}`) : [];

    const client = await pool.connect();
    try {
      const postResult = await client.query(
        `INSERT INTO collaboration_posts (company_id, author_id, type, title, body, visibility, media_paths)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, author_id, type, title, body, visibility, media_paths, created_at`,
        [companyId, authorId, type, (title && title.trim()) || null, body.trim(), visibility, mediaPaths.length > 0 ? mediaPaths : null]
      );
      const post = postResult.rows[0];

      if (visibility === 'departments') {
        const parsedDeptIds = typeof department_ids === 'string' ? JSON.parse(department_ids) : department_ids;
        for (const depId of parsedDeptIds) {
          await client.query(
            'INSERT INTO collaboration_post_departments (post_id, department_id) VALUES ($1, $2)',
            [post.id, depId]
          );
        }
      }

      let userIdsToNotify = [];
      if (visibility === 'all') {
        const users = await client.query(
          'SELECT id FROM users WHERE company_id = $1 AND id != $2',
          [companyId, authorId]
        );
        userIdsToNotify = users.rows.map((r) => r.id);
      } else {
        const users = await client.query(
          `SELECT u.id FROM users u
           JOIN collaboration_post_departments pd ON pd.department_id = u.department_id
           WHERE pd.post_id = $1 AND u.id != $2`,
          [post.id, authorId]
        );
        userIdsToNotify = users.rows.map((r) => r.id);
      }

      for (const uid of userIdsToNotify) {
        await client.query(
          `INSERT INTO notifications (user_id, kind, reference_id) VALUES ($1, 'collaboration_post', $2)`,
          [uid, post.id]
        );
      }

      const author = await client.query(
        'SELECT name FROM users WHERE id = $1',
        [authorId]
      );
      res.status(201).json({
        ...post,
        author_name: author.rows[0]?.name || null,
      });
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List notifications for current user
router.get('/notifications', async (req, res) => {
  try {
    const userId = req.user?.id;
    const unreadOnly = req.query.unread === 'true';
    let q = `SELECT n.id, n.kind, n.reference_id, n.read_at, n.created_at
             FROM notifications n
             WHERE n.user_id = $1`;
    const params = [userId];
    if (unreadOnly) {
      q += ' AND n.read_at IS NULL';
    }
    q += ' ORDER BY n.created_at DESC LIMIT 100';
    const r = await pool.query(q, params);
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark notification as read
router.patch('/notifications/:id/read', async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const r = await pool.query(
      `UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, userId]
    );
    if (r.rows.length === 0) return res.status(404).json({ error: 'Notification not found.' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
