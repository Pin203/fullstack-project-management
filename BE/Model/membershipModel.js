const { withTransaction } = require("../utils/withTransaction");
const pool = require("../config/db");

// Thêm 1 người vào workspace với 1 vai trò: "admin" | "member" | "viewer"
async function addMember(id, userId, workspaceId, role) {
  await pool.query(
    "INSERT INTO memberships (id, user_id, workspace_id, role) VALUES (?, ?, ?, ?)",
    [id, userId, workspaceId, role]
  );
}

// Xem ai đang ở trong workspace.
// Bảng memberships chỉ giữ mã user_id, muốn hiện tên và email phải nối (JOIN) sang bảng users.
async function getMembersByWorkspace(workspaceId) {
  const [rows] = await pool.query(
    `SELECT m.id, m.role, u.id AS user_id, u.name, u.email
     FROM memberships m
     JOIN users u ON u.id = m.user_id
     WHERE m.workspace_id = ?`,
    [workspaceId]
  );
  return rows;
}

// Tìm vai trò của 1 người trong 1 workspace. Không phải thành viên thì trả về undefined.
async function findMembership(userId, workspaceId) {
  const [rows] = await pool.query(
    "SELECT * FROM memberships WHERE user_id = ? AND workspace_id = ?",
    [userId, workspaceId]
  );
  return rows[0];
}

// Tìm 1 dòng membership theo id của chính nó (để biết nó thuộc workspace nào)
async function findMembershipById(id) {
  const [rows] = await pool.query("SELECT * FROM memberships WHERE id = ?", [id]);
  return rows[0];
}

// Khóa cùng một workspace trước khi đọc lại quyền và thay đổi thành viên.
// nextRole = null chỉ dùng cho thao tác xóa.
async function changeMembership(id, actorId, nextRole) {
  const membership = await findMembershipById(id);
  if (!membership) return "missing";
  const workspaceId = membership.workspace_id;

  return withTransaction(async (conn) => {
    await conn.query("SELECT id FROM workspaces WHERE id = ? FOR UPDATE", [workspaceId]);
    const [targets] = await conn.query(
      "SELECT role FROM memberships WHERE id = ? AND workspace_id = ? FOR UPDATE",
      [id, workspaceId]
    );
    if (!targets.length) return "missing";

    const [admins] = await conn.query(
      "SELECT user_id FROM memberships WHERE workspace_id = ? AND role = 'admin' FOR UPDATE",
      [workspaceId]
    );
    if (!admins.some((admin) => admin.user_id === actorId)) return "forbidden";
    if (targets[0].role === "admin" && nextRole !== "admin" && admins.length <= 1) {
      return "lastAdmin";
    }

    if (nextRole === null) {
      await conn.query("DELETE FROM memberships WHERE id = ?", [id]);
    } else {
      await conn.query("UPDATE memberships SET role = ? WHERE id = ?", [nextRole, id]);
    }
    return "ok";
  });
}

module.exports = {
  addMember,
  getMembersByWorkspace,
  findMembership,
  findMembershipById,
  changeMembership,
};
