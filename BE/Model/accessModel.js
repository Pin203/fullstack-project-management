const pool = require("../config/db");

// Mỗi hàm trả về id workspace chứa dữ liệu đó (hoặc undefined nếu không tồn tại).
// Chuỗi liên kết: task -> board -> project -> workspace

async function workspaceOfBoard(boardId) {
  const [rows] = await pool.query(
    `SELECT p.workspace_id FROM boards b
     JOIN projects p ON p.id = b.project_id
     WHERE b.id = ?`,
    [boardId]
  );
  return rows[0]?.workspace_id;
}

async function workspaceOfProject(projectId) {
  const [rows] = await pool.query(
    "SELECT workspace_id FROM projects WHERE id = ?",
    [projectId]
  );
  return rows[0]?.workspace_id;
}

async function workspaceOfTask(taskId) {
  const [rows] = await pool.query(
    `SELECT p.workspace_id FROM tasks t
     JOIN boards b ON b.id = t.board_id
     JOIN projects p ON p.id = b.project_id
     WHERE t.id = ?`,
    [taskId]
  );
  return rows[0]?.workspace_id;
}

// Nhiều thẻ cùng lúc (kéo thả gửi cả danh sách), trả về board_id & workspace_id
async function tasksScopeInfo(taskIds) {
  if (taskIds.length === 0) return [];
  const [rows] = await pool.query(
    `SELECT t.id, t.board_id, p.workspace_id FROM tasks t
     JOIN boards b ON b.id = t.board_id
     JOIN projects p ON p.id = b.project_id
     WHERE t.id IN (?)`,
    [taskIds]
  );
  return rows;
}

async function workspaceOfComment(commentId) {
  const [rows] = await pool.query(
    `SELECT p.workspace_id FROM comments c
     JOIN tasks t ON t.id = c.task_id
     JOIN boards b ON b.id = t.board_id
     JOIN projects p ON p.id = b.project_id
     WHERE c.id = ?`,
    [commentId]
  );
  return rows[0]?.workspace_id;
}

module.exports = {
  workspaceOfBoard,
  workspaceOfProject,
  workspaceOfTask,
  tasksScopeInfo,
  workspaceOfComment,
};