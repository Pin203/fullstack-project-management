const pool = require("../config/db");

// Các workspace mà user này là thành viên, kèm vai trò và số thành viên.
// Chỉ lấy qua bảng memberships nên không bao giờ lộ workspace của người khác.
async function getWorkspacesByUser(userId) {
  const [rows] = await pool.query(
    `SELECT w.id, w.name, m.role, (w.owner_id = m.user_id) AS is_owner,
            (SELECT COUNT(*) FROM memberships WHERE workspace_id = w.id) AS members
     FROM memberships m
     JOIN workspaces w ON w.id = m.workspace_id
     WHERE m.user_id = ?
     ORDER BY w.created_at`,
    [userId]
  );
  return rows;
}

// Các project thuộc danh sách workspace
async function getProjectsByWorkspaces(workspaceIds) {
  if (workspaceIds.length === 0) return []; // IN () rỗng sẽ báo lỗi SQL
  const [rows] = await pool.query(
    "SELECT id, name, workspace_id FROM projects WHERE workspace_id IN (?)",
    [workspaceIds]
  );
  return rows;
}

// Các bảng thuộc danh sách project, kèm tiến độ:
// total = tổng số task, done = số task trong các cột hoàn thành.
// LEFT JOIN để bảng chưa có task nào vẫn hiện (total = 0).
async function getBoardsWithProgress(projectIds, userId) {
  if (projectIds.length === 0) return [];
  const [rows] = await pool.query(
    `SELECT b.id, b.name, b.project_id, b.visibility,
            COUNT(t.id) AS total,
            COALESCE(SUM(l.is_done), 0) AS done
     FROM boards b
     JOIN board_access a ON a.board_id = b.id AND a.user_id = ?
     LEFT JOIN tasks t ON t.board_id = b.id
     LEFT JOIN lists l ON l.id = t.list_id
     WHERE b.project_id IN (?)
     GROUP BY b.id, b.name, b.project_id, b.visibility`,
    [userId, projectIds]
  );
  return rows;
}

module.exports = {
  getWorkspacesByUser,
  getProjectsByWorkspaces,
  getBoardsWithProgress,
};