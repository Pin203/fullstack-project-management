const { withTransaction } = require("../utils/withTransaction");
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
      "INSERT INTO workspaces (id, name, owner_id) VALUES (?, ?, ?)",
      [workspaceId, name, userId]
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

async function deleteWorkspaces(id, actorId) {
  return withTransaction(async (conn) => {
    const [[workspace]] = await conn.query(
      "SELECT owner_id FROM workspaces WHERE id = ? FOR UPDATE", [id]
    );
    if (workspace?.owner_id !== actorId) return 0;

    // treollo.sql không bật ON DELETE CASCADE. Xóa từ bảng con lên bảng cha.
    const scope = `JOIN boards b ON b.id = t.board_id
                   JOIN projects p ON p.id = b.project_id WHERE p.workspace_id = ?`;
    await conn.query(`DELETE a FROM task_activities a JOIN tasks t ON t.id = a.task_id ${scope}`, [id]);
    await conn.query(`DELETE c FROM comments c JOIN tasks t ON t.id = c.task_id ${scope}`, [id]);
    await conn.query(`DELETE t FROM tasks t ${scope}`, [id]);
    await conn.query(
      "DELETE b FROM boards b JOIN projects p ON p.id = b.project_id WHERE p.workspace_id = ?", [id]
    );
    await conn.query("DELETE FROM projects WHERE workspace_id = ?", [id]);
    await conn.query("DELETE FROM invitations WHERE workspace_id = ?", [id]);
    await conn.query("DELETE FROM memberships WHERE workspace_id = ?", [id]);
    await conn.query("DELETE FROM workspaces WHERE id = ?", [id]);
    return 1;
  });
}
async function findWorkspaceById(id) {
  const [rows] = await pool.query(
    "SELECT * FROM workspaces WHERE id = ?",
    [id]
  );
  return rows[0];
}

module.exports = { getWorkspacesByUser, createWorkspaces, updateWorkspaces, deleteWorkspaces, findWorkspaceById };