const { withTransaction } = require("../utils/withTransaction");
const { seedLists } = require("./listModel");
const pool = require("../config/db");

// Model = nơi DUY NHẤT được viết câu lệnh SQL, chạm vào database
async function getboardIdbuyProject(ProjectId, userId) {
  const [rows] = await pool.query(
    "SELECT b.* FROM boards b JOIN board_access a ON a.board_id=b.id WHERE b.project_id=? AND a.user_id=?",
    [ProjectId, userId]
  );
  return rows;
}
async function getBoardById(id) {
  const [rows] = await pool.query("SELECT * FROM boards WHERE id = ?", [id]);
  return rows[0];
}

async function creatboabr(id, name, projectId, visibility, userId) {
  return withTransaction(async (conn) => {
    const [[creator]] = await conn.query(
      `SELECT m.id FROM memberships m JOIN projects p ON p.workspace_id = m.workspace_id
       WHERE p.id = ? AND m.user_id = ? AND m.role IN ('member','admin') FOR UPDATE`,
      [projectId, userId]
    );
    if (!creator) return false;
    await conn.query("INSERT INTO boards (id, name, project_id, visibility) VALUES (?,?,?,?)",
      [id, name, projectId, visibility]);
    await conn.query("INSERT INTO board_members (board_id,membership_id,role) VALUES (?,?,'admin')",
      [id, creator.id]);
    await seedLists(conn, id);
    return true;
  });
}
async function getMembersByBoard(boardId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, a.role, u.avatar IS NOT NULL AS has_avatar
     FROM board_access a JOIN users u ON u.id = a.user_id
     WHERE a.board_id = ? AND a.role <> 'viewer'`,
    [boardId]
  );
  return rows;
}
module.exports = { getboardIdbuyProject,creatboabr,getBoardById,getMembersByBoard};