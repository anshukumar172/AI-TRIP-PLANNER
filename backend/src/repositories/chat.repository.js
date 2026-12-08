const db = require('../config/db');

const getHistory = async (userId, conversationId) => {
  const result = await db.query(
    `SELECT id, role, message, created_at
     FROM chat_messages
     WHERE user_id = $1 AND conversation_id = $2
     ORDER BY created_at ASC`,
    [userId, conversationId]
  );
  return result.rows;
};

const saveMessage = async (userId, conversationId, role, message) => {
  const res = await db.query(
    'INSERT INTO chat_messages (user_id, conversation_id, role, message) VALUES (?, ?, ?, ?)',
    [userId, conversationId, role, message]
  );
  if (res.rows?.[0]) return res.rows[0];
  const created = await db.query('SELECT * FROM chat_messages WHERE id = ?', [res.insertId]);
  return created.rows[0] || { id: res.insertId, user_id: userId, conversation_id: conversationId, role, message };
};

const clearHistory = async (userId, conversationId) => {
  await db.query('DELETE FROM chat_messages WHERE user_id = $1 AND conversation_id = $2', [
    userId,
    conversationId,
  ]);
};

module.exports = { getHistory, saveMessage, clearHistory };
