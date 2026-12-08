const db = require('../config/db');

const findAllByUser = async (userId, filters = {}) => {
  let query = 'SELECT * FROM trips WHERE user_id = ?';
  const params = [userId];

  if (filters.destination) {
    query += ' AND LOWER(destination) LIKE LOWER(?)';
    params.push(`%${filters.destination}%`);
  }
  if (filters.status) {
    query += ' AND status = ?';
    params.push(filters.status);
  }
  if (filters.planning_method) {
    query += ' AND planning_method = ?';
    params.push(filters.planning_method);
  }
  if (filters.start_date) {
    query += ' AND start_date >= ?';
    params.push(filters.start_date);
  }

  query += ' ORDER BY created_at DESC';
  const result = await db.query(query, params);
  return result.rows;
};

const findByIdAndUser = async (tripId, userId) => {
  const tripRes = await db.query('SELECT * FROM trips WHERE id = ? AND user_id = ?', [tripId, userId]);
  const trip = tripRes.rows[0];
  if (!trip) return null;

  const daysRes = await db.query(
    'SELECT * FROM itinerary_days WHERE trip_id = ? ORDER BY day_number ASC',
    [tripId]
  );
  const days = [];
  for (const day of daysRes.rows) {
    const actRes = await db.query(
      'SELECT * FROM itinerary_activities WHERE itinerary_day_id = ? ORDER BY id ASC',
      [day.id]
    );
    days.push({ ...day, activities: actRes.rows });
  }

  const destRes = await db.query('SELECT * FROM destinations WHERE trip_id = ? ORDER BY id ASC', [tripId]);
  const notesRes = await db.query('SELECT * FROM notes WHERE trip_id = ? ORDER BY created_at DESC', [tripId]);

  return {
    ...trip,
    days,
    destinations: destRes.rows,
    notes: notesRes.rows,
  };
};

const createTripWithItinerary = async (userId, tripData, days = [], destinations = []) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const tripRes = await client.query(
      `INSERT INTO trips (user_id, title, destination, start_date, end_date, duration, travellers, budget, preferences, description, planning_method, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        tripData.title,
        tripData.destination,
        tripData.start_date,
        tripData.end_date,
        tripData.duration,
        tripData.travellers || 1,
        tripData.budget || 0,
        JSON.stringify(tripData.preferences || []),
        tripData.description || '',
        tripData.planning_method || 'MANUAL',
        tripData.status || 'UPCOMING',
      ]
    );
    const tripId = tripRes.rows?.[0]?.id || tripRes.insertId;

    for (const day of days) {
      const dayRes = await client.query(
        'INSERT INTO itinerary_days (trip_id, day_number, date) VALUES (?, ?, ?)',
        [tripId, day.day_number, day.date || null]
      );
      const dayId = dayRes.rows?.[0]?.id || dayRes.insertId;
      for (const act of day.activities || []) {
        await client.query(
          `INSERT INTO itinerary_activities (itinerary_day_id, activity_time, activity_name, place_name, description, estimated_cost)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            dayId,
            act.activity_time || 'Morning',
            act.activity_name,
            act.place_name || '',
            act.description || '',
            act.estimated_cost || 0,
          ]
        );
      }
    }

    for (const dest of destinations) {
      await client.query(
        'INSERT INTO destinations (trip_id, place_name, location, description) VALUES (?, ?, ?, ?)',
        [tripId, dest.place_name, dest.location || '', dest.description || '']
      );
    }

    await client.query('COMMIT');
    if (tripRes.rows?.[0]) return tripRes.rows[0];
    const created = await db.query('SELECT * FROM trips WHERE id = ?', [tripId]);
    return created.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const updateTrip = async (tripId, userId, updates) => {
  const res = await db.query(
    `UPDATE trips
     SET title = COALESCE(?, title),
         destination = COALESCE(?, destination),
         start_date = COALESCE(?, start_date),
         end_date = COALESCE(?, end_date),
         duration = COALESCE(?, duration),
         travellers = COALESCE(?, travellers),
         budget = COALESCE(?, budget),
         preferences = COALESCE(?, preferences),
         description = COALESCE(?, description),
         status = COALESCE(?, status)
     WHERE id = ? AND user_id = ?`,
    [
      updates.title ?? null,
      updates.destination ?? null,
      updates.start_date ?? null,
      updates.end_date ?? null,
      updates.duration ?? null,
      updates.travellers ?? null,
      updates.budget ?? null,
      updates.preferences ? JSON.stringify(updates.preferences) : null,
      updates.description ?? null,
      updates.status ?? null,
      tripId,
      userId,
    ]
  );
  if (res.rows?.[0]) return res.rows[0];
  if (res.affectedRows === 0) return null;
  const updated = await db.query('SELECT * FROM trips WHERE id = ? AND user_id = ?', [tripId, userId]);
  return updated.rows[0] || null;
};

const deleteTrip = async (tripId, userId) => {
  const result = await db.query('DELETE FROM trips WHERE id = ? AND user_id = ?', [tripId, userId]);
  if (result.rows?.[0]) return result.rows[0];
  return result.affectedRows > 0 ? { id: tripId } : null;
};

module.exports = {
  findAllByUser,
  findByIdAndUser,
  createTripWithItinerary,
  updateTrip,
  deleteTrip,
};
