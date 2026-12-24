const pool = require("../config/db");

async function getCommentsByTask(taskId) {
  const [rows] = await pool.query(
    `SELECT c.*, u.name AS user_name, u.avatar IS NOT NULL AS has_avatar
     FROM comments c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.task_id = ?
     ORDER BY c.created_at ASC`,
    [taskId]
  );
  return rows;
}

async function findCommentById(id) {
  const [rows] = await pool.query("SELECT * FROM comments WHERE id = ?", [id]);
  return rows[0];
}

async function createComment(id, taskId, userId, content) {
  const [result] = await pool.query(
    "INSERT INTO comments (id, task_id, user_id, content) VALUES (?, ?, ?, ?)",
    [id, taskId, userId, content]
  );
  return result;
}

async function deleteComment(id) {
  const [result] = await pool.query("DELETE FROM comments WHERE id = ?", [id]);
  return result.affectedRows;
}

module.exports = { getCommentsByTask, findCommentById, createComment, deleteComment };