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
    `SELECT m.id, m.role, (w.owner_id = m.user_id) AS is_owner, u.id AS user_id, u.name, u.email, u.avatar IS NOT NULL AS has_avatar
     FROM memberships m
     JOIN workspaces w ON w.id = m.workspace_id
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
    const [[workspace]] = await conn.query("SELECT owner_id FROM workspaces WHERE id = ? FOR UPDATE", [workspaceId]);
    const [targets] = await conn.query(
      "SELECT user_id, role FROM memberships WHERE id = ? AND workspace_id = ? FOR UPDATE",
      [id, workspaceId]
    );
    if (!targets.length) return "missing";

    const target = targets[0];
    if (!workspace?.owner_id || target.user_id === workspace.owner_id) return "forbidden";
    const self = target.user_id === actorId;
    if (workspace.owner_id !== actorId && !(self && nextRole === null)) {
      const [[actor]] = await conn.query(
        "SELECT role FROM memberships WHERE workspace_id = ? AND user_id = ? FOR UPDATE",
        [workspaceId, actorId]
      );
      if (actor?.role !== "admin" || nextRole === "admin" ||
          (target.role === "admin" && !self)) return "forbidden";
    }

    if (nextRole === null) {
      await conn.query("DELETE FROM memberships WHERE id = ?", [id]);
    } else {
      if (nextRole === "viewer") {
        await conn.query("UPDATE board_members SET role = 'viewer' WHERE membership_id = ?", [id]);
      }
      await conn.query("UPDATE memberships SET role = ? WHERE id = ?", [nextRole, id]);
    }
    return "ok";
  });
}

// Cả hai giữ membership admin. Chỉ con trỏ owner_id thay đổi.
async function transferOwner(id, actorId) {
  const member = await findMembershipById(id);
  if (!member) return "missing";
  const workspaceId = member.workspace_id;
  return withTransaction(async (conn) => {
    const [[workspace]] = await conn.query(
      "SELECT owner_id FROM workspaces WHERE id = ? FOR UPDATE", [workspaceId]
    );
    if (workspace?.owner_id !== actorId) return "forbidden";
    const [[target]] = await conn.query(
      "SELECT user_id, role FROM memberships WHERE id = ? AND workspace_id = ? FOR UPDATE",
      [id, workspaceId]
    );
    if (target?.role !== "admin" || target.user_id === actorId) return "invalid";
    await conn.query("UPDATE workspaces SET owner_id = ? WHERE id = ?", [target.user_id, workspaceId]);
    await conn.query("DELETE FROM invitations WHERE workspace_id = ? AND role = 'admin'", [workspaceId]);
    return "ok";
  });
}

module.exports = {
  transferOwner,
  addMember,
  getMembersByWorkspace,
  findMembership,
  findMembershipById,
  changeMembership,
};
