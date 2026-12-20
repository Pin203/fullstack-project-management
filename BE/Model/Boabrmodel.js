const { withTransaction } = require("../utils/withTransaction");
const { seedLists } = require("./listModel");
const pool = require("../config/db");

// Model = nơi DUY NHẤT được viết câu lệnh SQL, chạm vào database
async function getboardIdbuyProject(ProjectId) {
  const [rows] = await pool.query(
    "SELECT * FROM boards WHERE project_id = ?",
    [ProjectId]
  );
  return rows;
}
async function getBoardById(id) {
  const [rows] = await pool.query("SELECT * FROM boards WHERE id = ?", [id]);
  return rows[0];
}

async function creatboabr(id, name, projectId) {
  return withTransaction(async (conn) => {
    await conn.query("INSERT INTO boards (id, name, project_id) VALUES (?,?,?)", [id, name, projectId]);
    await seedLists(conn, id);
  });
}
async function updateboabr(name,id) {
     const [result] = await pool.query(
    "UPDATE boards SET name = ? WHERE id = ?",
    [ name,id]
     )
     return result.affectedRows
}
async function deleteboabr(id) {
  const [result] = await pool.query(
    "DELETE FROM boards WHERE id = ?",
    [id]
  );
  return result.affectedRows;
}
async function getMembersByBoard(boardId) {
  const [rows] = await pool.query(
    `SELECT DISTINCT u.id, u.name, u.email
     FROM boards b
     JOIN projects p ON p.id = b.project_id
     JOIN memberships m ON m.workspace_id = p.workspace_id
     JOIN users u ON u.id = m.user_id
     WHERE b.id = ? AND m.role <> 'viewer'`,
    [boardId]
  );
  return rows;
}
module.exports = { getboardIdbuyProject,creatboabr,updateboabr, deleteboabr,getBoardById,getMembersByBoard};