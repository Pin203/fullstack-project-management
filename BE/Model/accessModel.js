const pool = require("../config/db");

async function boardAccess(userId, boardId, db = pool) {
  if (typeof boardId !== "string" || typeof userId !== "string") return null;
  const [rows] = await db.query(
    "SELECT * FROM board_access WHERE board_id = ? AND user_id = ?", [boardId, userId]
  );
  return rows[0];
}

async function workspaceOfProject(projectId) {
  const [rows] = await pool.query(
    "SELECT workspace_id FROM projects WHERE id = ?",
    [projectId]
  );
  return rows[0]?.workspace_id;
}

async function boardOfTask(id) {
  const [rows] = await pool.query("SELECT board_id FROM tasks WHERE id = ?", [id]);
  return rows[0]?.board_id;
}

async function boardOfComment(id) {
  const [rows] = await pool.query(
    "SELECT t.board_id FROM comments c JOIN tasks t ON t.id = c.task_id WHERE c.id = ?", [id]
  );
  return rows[0]?.board_id;
}

async function tasksScopeInfo(ids) {
  const [rows] = await pool.query("SELECT id, board_id FROM tasks WHERE id IN (?)", [ids]);
  return rows;
}

module.exports = { boardAccess, workspaceOfProject, boardOfTask, boardOfComment, tasksScopeInfo };
