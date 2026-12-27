const pool = require("../config/db");

// Model = nơi DUY NHẤT được viết câu lệnh SQL, chạm vào database
async function getProjecByworks(workspacesId) {
  const [rows] = await pool.query(
    "SELECT * FROM projects WHERE workspace_id = ?",
    [workspacesId]
  );
  return rows;
}
async function creatproject(id, name,workspacesId) {
  const [result] = await pool.query(
    "INSERT INTO  projects (id, name, workspace_id  ) VALUES (?,?,?) ",
    [id, name, workspacesId],
  );
   return result;
}
async function updateproject(name,id) {
     const [result] = await pool.query(
    "UPDATE projects SET name = ? WHERE id = ?",
    [ name,id]
     )
     return result.affectedRows
}
async function deleteproject(id, workspaceId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Khóa workspace trước để hai yêu cầu xóa không cùng thấy hai dự án.
    await conn.query("SELECT id FROM workspaces WHERE id = ? FOR UPDATE", [workspaceId]);
    const [projects] = await conn.query(
      "SELECT id, id = ? AS target FROM projects WHERE workspace_id = ? FOR UPDATE",
      [id, workspaceId]
    );
    if (!projects.some((row) => row.target)) {
      await conn.rollback();
      return "missing";
    }
    if (projects.length === 1) {
      await conn.rollback();
      return "last";
    }
    const [boards] = await conn.query(
      "SELECT id FROM boards WHERE project_id = ? LIMIT 1 FOR UPDATE", [id]
    );
    if (boards.length) {
      await conn.rollback();
      return "hasBoards";
    }
    await conn.query("DELETE FROM projects WHERE id = ? AND workspace_id = ?", [id, workspaceId]);
    await conn.commit();
    return "deleted";
  } catch (err) {
    await conn.rollback();
    if (err.code === "ER_ROW_IS_REFERENCED_2") return "hasBoards";
    throw err;
  } finally {
    conn.release();
  }
}
module.exports = {
  getProjecByworks,
  creatproject,
  updateproject,
  deleteproject
}