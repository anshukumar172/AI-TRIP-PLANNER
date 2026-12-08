const bcrypt = require('bcrypt');
const db = require('../config/db');
const logger = require('../config/logger');

const logAdminAction = async (adminId, action, entityType, entityId = null, details = '') => {
  try {
    await db.query(
      'INSERT INTO admin_activity_logs (admin_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)',
      [adminId, action, entityType, entityId, details]
    );
  } catch (err) {
    logger.error('Failed to write admin audit log', { action, message: err.message });
  }
};

const getDateRangeClause = (range, startDate, endDate, column = 'created_at') => {
  if (range === 'today') return { clause: `DATE(${column}) = CURDATE()`, params: [] };
  if (range === '7d') return { clause: `${column} >= DATE_SUB(NOW(), INTERVAL 7 DAY)`, params: [] };
  if (range === '30d') return { clause: `${column} >= DATE_SUB(NOW(), INTERVAL 30 DAY)`, params: [] };
  if (range === '90d') return { clause: `${column} >= DATE_SUB(NOW(), INTERVAL 90 DAY)`, params: [] };
  if (range === 'custom' && startDate && endDate) {
    return { clause: `DATE(${column}) BETWEEN ? AND ?`, params: [startDate, endDate] };
  }
  return { clause: '1=1', params: [] };
};

// 1. Dashboard Overview Stats
const getDashboardStats = async (_req, res, next) => {
  try {
    const [usersCount] = (await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'USER' AND status != 'DELETED'")).rows;
    const [activeUsers] = (await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'USER' AND status = 'ACTIVE'")).rows;
    const [tripsCount] = (await db.query('SELECT COUNT(*) AS total FROM trips')).rows;
    const [itinerariesCount] = (await db.query('SELECT COUNT(DISTINCT trip_id) AS total FROM itinerary_days')).rows;
    const [tripsToday] = (await db.query('SELECT COUNT(*) AS total FROM trips WHERE DATE(created_at) = CURDATE()')).rows;
    const [tripsMonth] = (await db.query('SELECT COUNT(*) AS total FROM trips WHERE YEAR(created_at) = YEAR(CURDATE()) AND MONTH(created_at) = MONTH(CURDATE())')).rows;
    const [aiTotal] = (await db.query('SELECT COUNT(*) AS total FROM ai_usage_logs')).rows;
    const [aiFailed] = (await db.query("SELECT COUNT(*) AS total FROM ai_usage_logs WHERE status = 'FAILED'")).rows;

    res.json({
      total_users: Number(usersCount?.total || 0),
      active_users: Number(activeUsers?.total || 0),
      total_trips: Number(tripsCount?.total || 0),
      total_itineraries: Number(itinerariesCount?.total || 0),
      trips_today: Number(tripsToday?.total || 0),
      trips_this_month: Number(tripsMonth?.total || 0),
      total_ai_requests: Number(aiTotal?.total || 0),
      failed_ai_requests: Number(aiFailed?.total || 0),
    });
  } catch (err) {
    next(err);
  }
};

const getUsersChart = async (req, res, next) => {
  try {
    const { range = '30d', start_date, end_date, group_by = 'day' } = req.query;
    const { clause, params } = getDateRangeClause(range, start_date, end_date, 'created_at');
    const fmt = group_by === 'month' ? '%Y-%m' : group_by === 'week' ? '%x-W%v' : '%Y-%m-%d';

    const result = await db.query(
      `SELECT DATE_FORMAT(created_at, '${fmt}') AS period, COUNT(*) AS count
       FROM users
       WHERE role = 'USER' AND status != 'DELETED' AND ${clause}
       GROUP BY period
       ORDER BY period ASC`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
};

const getTripsChart = async (req, res, next) => {
  try {
    const { range = '30d', start_date, end_date, group_by = 'day' } = req.query;
    const { clause, params } = getDateRangeClause(range, start_date, end_date, 'created_at');
    const fmt = group_by === 'month' ? '%Y-%m' : group_by === 'week' ? '%x-W%v' : '%Y-%m-%d';

    const result = await db.query(
      `SELECT DATE_FORMAT(created_at, '${fmt}') AS period, COUNT(*) AS count
       FROM trips
       WHERE ${clause}
       GROUP BY period
       ORDER BY period ASC`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
};

const getPopularDestinations = async (_req, res, next) => {
  try {
    const result = await db.query(
      `SELECT destination, COUNT(*) AS trip_count
       FROM trips
       GROUP BY destination
       ORDER BY trip_count DESC
       LIMIT 10`
    );
    res.json({ destinations: result.rows });
  } catch (err) {
    next(err);
  }
};

const getAiUsageAnalytics = async (req, res, next) => {
  try {
    const { range = '30d', start_date, end_date } = req.query;
    const { clause, params } = getDateRangeClause(range, start_date, end_date, 'created_at');

    const [summary] = (
      await db.query(
        `SELECT
           COUNT(*) AS total_requests,
           SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) AS successful_requests,
           SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed_requests,
           ROUND(AVG(response_time_ms)) AS avg_response_time_ms,
           SUM(CASE WHEN endpoint_type = 'MANUAL' THEN 1 ELSE 0 END) AS manual_requests,
           SUM(CASE WHEN endpoint_type = 'CHATBOT' THEN 1 ELSE 0 END) AS chatbot_requests
         FROM ai_usage_logs
         WHERE ${clause}`,
        params
      )
    ).rows;

    const byDay = await db.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date,
              COUNT(*) AS total,
              SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) AS success,
              SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END) AS failed
       FROM ai_usage_logs
       WHERE ${clause}
       GROUP BY date
       ORDER BY date ASC`,
      params
    );

    const errorCategories = await db.query(
      `SELECT COALESCE(error_category, 'Unknown') AS category, COUNT(*) AS count
       FROM ai_usage_logs
       WHERE status = 'FAILED' AND ${clause}
       GROUP BY category
       ORDER BY count DESC`,
      params
    );

    const byUser = await db.query(
      `SELECT u.id, u.full_name, u.email, COUNT(a.id) AS request_count
       FROM ai_usage_logs a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE ${clause.replace(/created_at/g, 'a.created_at')}
       GROUP BY u.id, u.full_name, u.email
       ORDER BY request_count DESC
       LIMIT 10`,
      params
    );

    const total = Number(summary?.total_requests || 0);
    const failed = Number(summary?.failed_requests || 0);

    res.json({
      configured_model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      total_requests: total,
      successful_requests: Number(summary?.successful_requests || 0),
      failed_requests: failed,
      error_rate_percent: total > 0 ? Number(((failed / total) * 100).toFixed(2)) : 0,
      avg_response_time_ms: Number(summary?.avg_response_time_ms || 0),
      manual_requests: Number(summary?.manual_requests || 0),
      chatbot_requests: Number(summary?.chatbot_requests || 0),
      daily_trend: byDay.rows,
      error_categories: errorCategories.rows,
      requests_per_user: byUser.rows,
    });
  } catch (err) {
    next(err);
  }
};

// 2. User Management
const getUsers = async (req, res, next) => {
  try {
    const { search = '', filter = 'all', page = 1, limit = 10 } = req.query;
    const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

    let where = "u.status != 'DELETED'";
    const params = [];

    if (search) {
      where += ' AND (LOWER(u.full_name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?) OR CAST(u.id AS CHAR) = ?)';
      params.push(`%${search}%`, `%${search}%`, search);
    }

    if (filter === 'active') where += " AND u.status = 'ACTIVE'";
    else if (filter === 'inactive') where += " AND u.status IN ('INACTIVE', 'SUSPENDED')";
    else if (filter === 'recent') where += ' AND u.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';

    let having = '';
    if (filter === 'with_trips') having = 'HAVING trip_count > 0';
    else if (filter === 'without_trips') having = 'HAVING trip_count = 0';

    const usersRes = await db.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.status, u.last_login, u.created_at,
              COUNT(t.id) AS trip_count
       FROM users u
       LEFT JOIN trips t ON t.user_id = u.id
       WHERE ${where}
       GROUP BY u.id
       ${having}
       ORDER BY u.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [countRow] = (
      await db.query(`SELECT COUNT(*) AS total FROM users u WHERE ${where}`, params)
    ).rows;

    res.json({ users: usersRes.rows, total: Number(countRow?.total || 0), page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
};

const getUserDetails = async (req, res, next) => {
  try {
    const userRes = await db.query(
      'SELECT id, full_name, email, phone, role, status, last_login, created_at, updated_at FROM users WHERE id = ?',
      [req.params.id]
    );
    const user = userRes.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const tripsRes = await db.query('SELECT * FROM trips WHERE user_id = ? ORDER BY created_at DESC', [req.params.id]);
    const [aiCount] = (await db.query('SELECT COUNT(*) AS total FROM ai_usage_logs WHERE user_id = ?', [req.params.id])).rows;
    const reportsRes = await db.query('SELECT * FROM user_reports WHERE user_id = ? ORDER BY created_at DESC', [req.params.id]);

    await logAdminAction(req.user.id, 'VIEW_USER', 'USER', Number(req.params.id), `Viewed user ${user.email}`);

    res.json({
      user,
      total_trips: tripsRes.rows.length,
      total_ai_requests: Number(aiCount?.total || 0),
      trips: tripsRes.rows,
      reports: reportsRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use ACTIVE, INACTIVE, or SUSPENDED.' });
    }

    const targetRes = await db.query('SELECT id, role, email FROM users WHERE id = ?', [req.params.id]);
    const target = targetRes.rows[0];
    if (!target) return res.status(404).json({ error: 'User not found.' });

    if (target.role === 'ADMIN') {
      return res.status(403).json({ error: 'Cannot deactivate or suspend the Administrator account.' });
    }

    await db.query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    await logAdminAction(req.user.id, `USER_${status}`, 'USER', Number(req.params.id), `Changed status to ${status}`);

    res.json({ message: `User status updated to ${status}.` });
  } catch (err) {
    next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const targetRes = await db.query('SELECT id, role, email FROM users WHERE id = ?', [req.params.id]);
    const target = targetRes.rows[0];
    if (!target) return res.status(404).json({ error: 'User not found.' });

    if (target.role === 'ADMIN' || Number(req.params.id) === req.user.id) {
      return res.status(403).json({ error: 'The Administrator account cannot be deleted.' });
    }

    await db.query("UPDATE users SET status = 'DELETED' WHERE id = ?", [req.params.id]);
    await logAdminAction(req.user.id, 'DELETE_USER', 'USER', Number(req.params.id), `Soft-deleted user ${target.email}`);

    res.json({ message: 'User account deleted.' });
  } catch (err) {
    next(err);
  }
};

// 3. Trip Management
const getAllTrips = async (req, res, next) => {
  try {
    const { destination = '', user = '', status = '', start_date = '', sort = 'desc', page = 1, limit = 10 } = req.query;
    const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

    let where = '1=1';
    const params = [];
    if (destination) {
      where += ' AND LOWER(t.destination) LIKE LOWER(?)';
      params.push(`%${destination}%`);
    }
    if (user) {
      where += ' AND (LOWER(u.full_name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?))';
      params.push(`%${user}%`, `%${user}%`);
    }
    if (status) {
      where += ' AND t.status = ?';
      params.push(status);
    }
    if (start_date) {
      where += ' AND t.start_date >= ?';
      params.push(start_date);
    }

    const order = sort === 'asc' ? 'ASC' : 'DESC';
    const tripsRes = await db.query(
      `SELECT t.*, u.full_name AS user_name, u.email AS user_email
       FROM trips t
       JOIN users u ON t.user_id = u.id
       WHERE ${where}
       ORDER BY t.created_at ${order}
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [countRow] = (
      await db.query(`SELECT COUNT(*) AS total FROM trips t JOIN users u ON t.user_id = u.id WHERE ${where}`, params)
    ).rows;

    res.json({ trips: tripsRes.rows, total: Number(countRow?.total || 0), page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
};

const getAdminTripById = async (req, res, next) => {
  try {
    const tripRes = await db.query(
      `SELECT t.*, u.full_name AS user_name, u.email AS user_email
       FROM trips t JOIN users u ON t.user_id = u.id WHERE t.id = ?`,
      [req.params.id]
    );
    const trip = tripRes.rows[0];
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });

    const daysRes = await db.query('SELECT * FROM itinerary_days WHERE trip_id = ? ORDER BY day_number ASC', [trip.id]);
    const days = [];
    for (const day of daysRes.rows) {
      const actRes = await db.query('SELECT * FROM itinerary_activities WHERE itinerary_day_id = ? ORDER BY id ASC', [day.id]);
      days.push({ ...day, activities: actRes.rows });
    }

    await logAdminAction(req.user.id, 'VIEW_TRIP', 'TRIP', trip.id, `Viewed trip to ${trip.destination}`);
    res.json({ trip: { ...trip, days } });
  } catch (err) {
    next(err);
  }
};

const deleteAdminTrip = async (req, res, next) => {
  try {
    const result = await db.query('DELETE FROM trips WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Trip not found.' });

    await logAdminAction(req.user.id, 'DELETE_TRIP', 'TRIP', Number(req.params.id), 'Deleted trip');
    res.json({ message: 'Trip deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// 4. Itinerary Management
const getAllItineraries = async (req, res, next) => {
  try {
    const { destination = '', page = 1, limit = 10 } = req.query;
    const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

    let where = '1=1';
    const params = [];
    if (destination) {
      where += ' AND LOWER(t.destination) LIKE LOWER(?)';
      params.push(`%${destination}%`);
    }

    const result = await db.query(
      `SELECT t.id AS trip_id, t.title, t.destination, t.duration, t.planning_method, t.created_at,
              u.full_name AS user_name, u.email AS user_email,
              COUNT(DISTINCT d.id) AS day_count,
              COUNT(a.id) AS activity_count
       FROM trips t
       JOIN users u ON t.user_id = u.id
       LEFT JOIN itinerary_days d ON d.trip_id = t.id
       LEFT JOIN itinerary_activities a ON a.itinerary_day_id = d.id
       WHERE ${where}
       GROUP BY t.id
       ORDER BY t.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    res.json({ itineraries: result.rows });
  } catch (err) {
    next(err);
  }
};

const deleteItineraryByTripId = async (req, res, next) => {
  try {
    const result = await db.query('DELETE FROM itinerary_days WHERE trip_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Itinerary not found.' });

    await logAdminAction(req.user.id, 'DELETE_ITINERARY', 'ITINERARY', Number(req.params.id), 'Cleared trip itinerary');
    res.json({ message: 'Itinerary deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// 5. Reports & Feedback
const getReports = async (req, res, next) => {
  try {
    const { search = '', status = '' } = req.query;
    let where = '1=1';
    const params = [];

    if (search) {
      where += ' AND (LOWER(r.subject) LIKE LOWER(?) OR LOWER(r.description) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?))';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      where += ' AND r.status = ?';
      params.push(status);
    }

    const result = await db.query(
      `SELECT r.*, u.full_name AS user_name, u.email AS user_email
       FROM user_reports r
       JOIN users u ON r.user_id = u.id
       WHERE ${where}
       ORDER BY r.created_at DESC`,
      params
    );
    res.json({ reports: result.rows });
  } catch (err) {
    next(err);
  }
};

const updateReportStatus = async (req, res, next) => {
  try {
    const { status, admin_note = '' } = req.body;
    const allowed = ['PENDING', 'IN_PROGRESS', 'RESOLVED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid report status.' });
    }

    const resolvedAt = status === 'RESOLVED' ? new Date() : null;
    const result = await db.query(
      'UPDATE user_reports SET status = ?, admin_note = ?, resolved_at = ? WHERE id = ?',
      [status, admin_note, resolvedAt, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Report not found.' });

    await logAdminAction(req.user.id, 'RESOLVE_REPORT', 'REPORT', Number(req.params.id), `Marked report as ${status}`);
    res.json({ message: 'Report updated.' });
  } catch (err) {
    next(err);
  }
};

// 6. Activity Logs
const getActivityLogs = async (req, res, next) => {
  try {
    const { search = '', start_date = '', end_date = '', page = 1, limit = 20 } = req.query;
    const offset = (Math.max(1, Number(page)) - 1) * Number(limit);

    let where = '1=1';
    const params = [];
    if (search) {
      where += ' AND (LOWER(l.action) LIKE LOWER(?) OR LOWER(l.details) LIKE LOWER(?))';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (start_date && end_date) {
      where += ' AND DATE(l.created_at) BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    const result = await db.query(
      `SELECT l.*, u.email AS admin_email
       FROM admin_activity_logs l
       JOIN users u ON l.admin_id = u.id
       WHERE ${where}
       ORDER BY l.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );
    res.json({ logs: result.rows });
  } catch (err) {
    next(err);
  }
};

// 7. System Monitoring
const getSystemHealth = async (_req, res) => {
  let dbStatus = 'CONNECTED';
  try {
    await db.query('SELECT 1');
  } catch {
    dbStatus = 'DISCONNECTED';
  }

  let avgResponseMs = 0;
  try {
    const [row] = (await db.query('SELECT ROUND(AVG(response_time_ms)) AS avg_ms FROM ai_usage_logs')).rows;
    avgResponseMs = Number(row?.avg_ms || 0);
  } catch {
    avgResponseMs = 0;
  }

  res.json({
    backend_status: 'HEALTHY',
    database_status: dbStatus,
    groq_configured: Boolean(process.env.GROQ_API_KEY),
    configured_model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    uptime_seconds: Math.floor(process.uptime()),
    avg_ai_response_ms: avgResponseMs,
    timestamp: new Date().toISOString(),
  });
};

const getSystemErrors = async (_req, res, next) => {
  try {
    const failedAi = await db.query(
      `SELECT id, endpoint_type, model, response_time_ms, error_category, created_at
       FROM ai_usage_logs
       WHERE status = 'FAILED'
       ORDER BY created_at DESC
       LIMIT 20`
    );
    res.json({ failed_ai_requests: failedAi.rows });
  } catch (err) {
    next(err);
  }
};

// 8. Admin Profile & Settings
const getAdminProfile = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, full_name, email, phone, role, status, last_login, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({
      admin: result.rows[0],
      config: {
        groq_model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        groq_key_configured: Boolean(process.env.GROQ_API_KEY),
        environment: process.env.NODE_ENV || 'development',
      },
    });
  } catch (err) {
    next(err);
  }
};

const updateAdminProfile = async (req, res, next) => {
  try {
    if (req.body.role) {
      return res.status(403).json({ error: 'Admin role cannot be modified.' });
    }
    const { full_name, email, phone } = req.body;
    await db.query(
      'UPDATE users SET full_name = COALESCE(?, full_name), email = COALESCE(?, email), phone = COALESCE(?, phone) WHERE id = ?',
      [full_name || null, email || null, phone || null, req.user.id]
    );
    await logAdminAction(req.user.id, 'SETTINGS_CHANGED', 'ADMIN', req.user.id, 'Updated admin profile');
    const updated = await db.query(
      'SELECT id, full_name, email, phone, role, status, last_login, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json({ admin: updated.rows[0] });
  } catch (err) {
    next(err);
  }
};

const changeAdminPassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password || new_password.length < 8) {
      return res.status(400).json({ error: 'Valid current password and new password (min 8 chars) are required.' });
    }

    const userRes = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const valid = await bcrypt.compare(current_password, userRes.rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
    await logAdminAction(req.user.id, 'PASSWORD_CHANGED', 'ADMIN', req.user.id, 'Admin changed password');

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

const adminLogout = async (req, res) => {
  await logAdminAction(req.user.id, 'ADMIN_LOGOUT', 'USER', req.user.id, 'Admin logged out');
  res.json({ message: 'Logged out successfully.' });
};

module.exports = {
  getDashboardStats,
  getUsersChart,
  getTripsChart,
  getPopularDestinations,
  getAiUsageAnalytics,
  getUsers,
  getUserDetails,
  updateUserStatus,
  deleteUser,
  getAllTrips,
  getAdminTripById,
  deleteAdminTrip,
  getAllItineraries,
  deleteItineraryByTripId,
  getReports,
  updateReportStatus,
  getActivityLogs,
  getSystemHealth,
  getSystemErrors,
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
  adminLogout,
};
