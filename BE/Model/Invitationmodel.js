const { randomUUID } = require("node:crypto");
const { withTransaction } = require("../utils/withTransaction");

// Cùng thứ tự khóa với thao tác đổi quyền thành viên.
async function lockWorkspace(conn, workspaceId, invitedBy, role) {
  const [[workspace]] = await conn.query("SELECT owner_id FROM workspaces WHERE id = ? FOR UPDATE", [workspaceId]);
  const [rows] = await conn.query(
    "SELECT role FROM memberships WHERE workspace_id = ? AND user_id = ? FOR UPDATE",
    [workspaceId, invitedBy]
  );
  return rows[0]?.role === "admin" && (role !== "admin" || workspace?.owner_id === invitedBy);
}

function createInvitation({ id, email, workspaceId, role, invitedBy }) {
  return withTransaction(async (conn) => {
    if (!(await lockWorkspace(conn, workspaceId, invitedBy, role))) return "forbidden";
    const [members] = await conn.query(
      "SELECT m.id FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.workspace_id = ? AND u.email = ?",
      [workspaceId, email]
    );
    if (members.length) return "member";

    if (role !== "admin") {
      const [pending] = await conn.query(
        "SELECT id FROM invitations WHERE workspace_id = ? AND email = ? AND role = 'admin' AND invited_by <> ? AND created_at > NOW() - INTERVAL 24 HOUR",
        [workspaceId, email, invitedBy]
      );
      if (pending.length) return "forbidden";
    }
    // Gửi lại sẽ thay mã cũ, kể cả khi admin đổi vai trò mời.
    await conn.query("DELETE FROM invitations WHERE workspace_id = ? AND email = ?", [workspaceId, email]);
    await conn.query(
      "INSERT INTO invitations (id, email, workspace_id, role, invited_by) VALUES (?, ?, ?, ?, ?)",
      [id, email, workspaceId, role, invitedBy]
    );
    return "created";
  });
}

function acceptInvitation({ id, workspaceId, invitedBy, role, exp }, userId) {
  return withTransaction(async (conn) => {
    if (!(await lockWorkspace(conn, workspaceId, invitedBy, role))) return "invalid";
    const [rows] = await conn.query(
      "SELECT email FROM invitations WHERE id = ? AND workspace_id = ? AND invited_by = ? AND role = ? FOR UPDATE",
      [id, workspaceId, invitedBy, role]
    );
    if (!rows.length || !(exp > Date.now() / 1000)) return "invalid";

    const [users] = await conn.query("SELECT email FROM users WHERE id = ? FOR UPDATE", [userId]);
    if (users[0]?.email.toLowerCase() !== rows[0].email) return "wrongAccount";

    const [members] = await conn.query(
      "SELECT id FROM memberships WHERE workspace_id = ? AND user_id = ? FOR UPDATE",
      [workspaceId, userId]
    );
    if (!members.length) {
      await conn.query(
        "INSERT INTO memberships (id, user_id, workspace_id, role) VALUES (?, ?, ?, ?)",
        [randomUUID(), userId, workspaceId, role]
      );
    }
    await conn.query("DELETE FROM invitations WHERE id = ?", [id]);
    return "accepted";
  });
}

module.exports = { createInvitation, acceptInvitation };
