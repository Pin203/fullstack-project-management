const pool = require("../config/db");
const crypto = require("crypto");




async function getWorkspacesByUser(userId) {
  const [rows] = await pool.query(
    `SELECT w.*, m.role
     FROM workspaces w
     JOIN memberships m ON m.workspace_id = w.id
     WHERE m.user_id = ?
     ORDER BY w.created_at`,
    [userId]
  );
  return rows;
}


async function createWorkspaces(workspaceId, name, userId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Thêm workspace với ID đã được Controller sinh sẵn
    await connection.query(
      "INSERT INTO workspaces (id, name) VALUES (?, ?)",
      [workspaceId, name]
    );

    // 2. Tự sinh một UUID riêng cho bảng memberships để làm khóa chính (id)
    const membershipId = crypto.randomUUID();

    // 3. Gắn quyền admin vào bảng memberships (có truyền đủ id, user_id, workspace_id, role)
    await connection.query(
      "INSERT INTO memberships (id, user_id, workspace_id, role) VALUES (?, ?, ?, ?)",
      [membershipId, userId, workspaceId, 'admin']
    );
    // 4. Tạo sẵn 1 project mặc định (người dùng không thấy, chỉ để chứa bảng)
    await connection.query(
      "INSERT INTO projects (id, name, workspace_id) VALUES (?, ?, ?)",
      [crypto.randomUUID(), "Mặc định", workspaceId]
    );

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateWorkspaces(name, id) {
  const [result] = await pool.query(
    "UPDATE workspaces SET name = ? WHERE id = ?",
    [name, id]
  );
  return result.affectedRows;
}

async function deleteWorkspaces(id) {
  const [result] = await pool.query(
    "DELETE FROM workspaces WHERE id = ?",
    [id]
  );
  return result.affectedRows;
}
async function findWorkspaceById(id) {
  const [rows] = await pool.query(
    "SELECT * FROM workspaces WHERE id = ?",
    [id]
  );
  return rows[0];
}

module.exports = { getWorkspacesByUser, createWorkspaces, updateWorkspaces, deleteWorkspaces, findWorkspaceById };