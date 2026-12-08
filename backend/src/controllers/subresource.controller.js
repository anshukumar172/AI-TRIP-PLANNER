const db = require('../config/db');
const chatRepo = require('../repositories/chat.repository');

const verifyTripOwner = async (tripId, userId) => {
  const res = await db.query('SELECT id FROM trips WHERE id = ? AND user_id = ?', [tripId, userId]);
  return res.rows.length > 0;
};

// Destinations
const getDestinations = async (req, res, next) => {
  try {
    if (!(await verifyTripOwner(req.params.id, req.user.id))) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const result = await db.query('SELECT * FROM destinations WHERE trip_id = ? ORDER BY id ASC', [req.params.id]);
    res.json({ destinations: result.rows });
  } catch (err) {
    next(err);
  }
};

const addDestination = async (req, res, next) => {
  try {
    if (!(await verifyTripOwner(req.params.id, req.user.id))) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const { place_name, location = '', description = '' } = req.body;
    const result = await db.query(
      'INSERT INTO destinations (trip_id, place_name, location, description) VALUES (?, ?, ?, ?)',
      [req.params.id, place_name, location, description]
    );
    const created = await db.query('SELECT * FROM destinations WHERE id = ?', [result.insertId]);
    res.status(201).json({ destination: created.rows[0] });
  } catch (err) {
    next(err);
  }
};

const updateDestination = async (req, res, next) => {
  try {
    const { place_name = null, location = null, description = null } = req.body;
    const result = await db.query(
      `UPDATE destinations d
       INNER JOIN trips t ON d.trip_id = t.id
       SET d.place_name = COALESCE(?, d.place_name),
           d.location = COALESCE(?, d.location),
           d.description = COALESCE(?, d.description)
       WHERE d.id = ? AND t.user_id = ?`,
      [place_name, location, description, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Destination not found.' });
    const updated = await db.query('SELECT * FROM destinations WHERE id = ?', [req.params.id]);
    res.json({ destination: updated.rows[0] });
  } catch (err) {
    next(err);
  }
};

const deleteDestination = async (req, res, next) => {
  try {
    const result = await db.query(
      `DELETE d FROM destinations d
       INNER JOIN trips t ON d.trip_id = t.id
       WHERE d.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Destination not found.' });
    res.json({ message: 'Destination deleted.' });
  } catch (err) {
    next(err);
  }
};

// Itinerary Activities
const getItinerary = async (req, res, next) => {
  try {
    if (!(await verifyTripOwner(req.params.id, req.user.id))) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const days = await db.query('SELECT * FROM itinerary_days WHERE trip_id = ? ORDER BY day_number ASC', [
      req.params.id,
    ]);
    res.json({ days: days.rows });
  } catch (err) {
    next(err);
  }
};

const addItineraryActivity = async (req, res, next) => {
  try {
    if (!(await verifyTripOwner(req.params.id, req.user.id))) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const { itinerary_day_id, activity_time, activity_name, place_name = '', description = '', estimated_cost = 0 } = req.body;
    const result = await db.query(
      `INSERT INTO itinerary_activities (itinerary_day_id, activity_time, activity_name, place_name, description, estimated_cost)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [itinerary_day_id, activity_time, activity_name, place_name, description, estimated_cost]
    );
    const created = await db.query('SELECT * FROM itinerary_activities WHERE id = ?', [result.insertId]);
    res.status(201).json({ activity: created.rows[0] });
  } catch (err) {
    next(err);
  }
};

const updateItineraryActivity = async (req, res, next) => {
  try {
    const { activity_time = null, activity_name = null, place_name = null, description = null, estimated_cost = null } = req.body;
    const result = await db.query(
      `UPDATE itinerary_activities a
       INNER JOIN itinerary_days d ON a.itinerary_day_id = d.id
       INNER JOIN trips t ON d.trip_id = t.id
       SET a.activity_time = COALESCE(?, a.activity_time),
           a.activity_name = COALESCE(?, a.activity_name),
           a.place_name = COALESCE(?, a.place_name),
           a.description = COALESCE(?, a.description),
           a.estimated_cost = COALESCE(?, a.estimated_cost)
       WHERE a.id = ? AND t.user_id = ?`,
      [activity_time, activity_name, place_name, description, estimated_cost, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Activity not found.' });
    const updated = await db.query('SELECT * FROM itinerary_activities WHERE id = ?', [req.params.id]);
    res.json({ activity: updated.rows[0] });
  } catch (err) {
    next(err);
  }
};

const deleteItineraryActivity = async (req, res, next) => {
  try {
    const result = await db.query(
      `DELETE a FROM itinerary_activities a
       INNER JOIN itinerary_days d ON a.itinerary_day_id = d.id
       INNER JOIN trips t ON d.trip_id = t.id
       WHERE a.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Activity not found.' });
    res.json({ message: 'Activity deleted.' });
  } catch (err) {
    next(err);
  }
};

// Notes
const getNotes = async (req, res, next) => {
  try {
    if (!(await verifyTripOwner(req.params.id, req.user.id))) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const result = await db.query('SELECT * FROM notes WHERE trip_id = ? AND user_id = ? ORDER BY created_at DESC', [
      req.params.id,
      req.user.id,
    ]);
    res.json({ notes: result.rows });
  } catch (err) {
    next(err);
  }
};

const addNote = async (req, res, next) => {
  try {
    if (!(await verifyTripOwner(req.params.id, req.user.id))) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    const result = await db.query(
      'INSERT INTO notes (trip_id, user_id, note) VALUES (?, ?, ?)',
      [req.params.id, req.user.id, req.body.note]
    );
    const created = await db.query('SELECT * FROM notes WHERE id = ?', [result.insertId]);
    res.status(201).json({ note: created.rows[0] });
  } catch (err) {
    next(err);
  }
};

const updateNote = async (req, res, next) => {
  try {
    const result = await db.query(
      'UPDATE notes SET note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      [req.body.note, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Note not found.' });
    const updated = await db.query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    res.json({ note: updated.rows[0] });
  } catch (err) {
    next(err);
  }
};

const deleteNote = async (req, res, next) => {
  try {
    const result = await db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Note not found.' });
    res.json({ message: 'Note deleted.' });
  } catch (err) {
    next(err);
  }
};

// Chat History
const getChatHistory = async (req, res, next) => {
  try {
    const messages = await chatRepo.getHistory(req.user.id, req.params.conversationId);
    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

const deleteChatHistory = async (req, res, next) => {
  try {
    await chatRepo.clearHistory(req.user.id, req.params.conversationId);
    res.json({ message: 'Chat history cleared.' });
  } catch (err) {
    next(err);
  }
};

// User Reports & Feedback
const submitReport = async (req, res, next) => {
  try {
    const { trip_id = null, subject, description } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ error: 'Subject and description are required.' });
    }
    const result = await db.query(
      'INSERT INTO user_reports (user_id, trip_id, subject, description) VALUES (?, ?, ?, ?)',
      [req.user.id, trip_id || null, subject.trim(), description.trim()]
    );
    const created = await db.query('SELECT * FROM user_reports WHERE id = ?', [result.insertId]);
    res.status(201).json({ report: created.rows[0] });
  } catch (err) {
    next(err);
  }
};

const getMyReports = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT * FROM user_reports WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ reports: result.rows });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDestinations,
  addDestination,
  updateDestination,
  deleteDestination,
  getItinerary,
  addItineraryActivity,
  updateItineraryActivity,
  deleteItineraryActivity,
  getNotes,
  addNote,
  updateNote,
  deleteNote,
  getChatHistory,
  deleteChatHistory,
  submitReport,
  getMyReports,
};
