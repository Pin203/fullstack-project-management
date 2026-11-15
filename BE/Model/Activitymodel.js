const pool = require("../config/db");
const crypto = require("crypto");

async function logActivity(db, taskId, userId, type, from = null, to = null) {
  await db.query(
    "INSERT INTO task_activities (id, task_id, user_id, type, from_value, to_value) VALUES (?, ?, ?, ?, ?, ?)",
    [crypto.randomUUID(), taskId, userId, type, from, to]
  );
}

async function getActivitiesByTask(taskId) {
  const [rows] = await pool.query(
    `SELECT a.id, a.type, a.from_value, a.to_value, a.user_id, a.created_at, u.name AS user_name
     FROM task_activities a
     LEFT JOIN users u ON u.id = a.user_id
     WHERE a.task_id = ?
     ORDER BY a.created_at ASC`,
    [taskId]
  );
  return rows;
}

module.exports = { logActivity, getActivitiesByTask };