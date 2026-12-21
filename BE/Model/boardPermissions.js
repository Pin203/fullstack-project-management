const pool = require("../config/db");
const { withTransaction } = require("../utils/withTransaction");
const { boardAccess } = require("./accessModel");

async function candidates(boardId, workspaceId, userId) {
  const [rows] = await pool.query(
    `SELECT m.id, m.user_id = ? AS is_self, u.name, u.email, m.role AS workspace_role,
            w.owner_id = m.user_id AS is_owner, bm.role AS grant_role
     FROM memberships m JOIN users u ON u.id = m.user_id
     JOIN workspaces w ON w.id = m.workspace_id
     LEFT JOIN board_members bm ON bm.membership_id = m.id AND bm.board_id = ?
     WHERE m.workspace_id = ? ORDER BY is_owner DESC, u.name`,
    [userId, boardId, workspaceId]
  );
  return rows;
}

function grant(conn, boardId, membershipId, role) {
  return conn.query(
    `INSERT INTO board_members (board_id, membership_id, role) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE role = VALUES(role)`, [boardId, membershipId, role]
  );
}

// Cùng thứ tự khóa với đổi vai trò workspace. Đọc lại quyền sau khi lấy khóa.
function manage({ workspaceId, boardId, userId }, change) {
  return withTransaction(async (conn) => {
    const [[workspace]] = await conn.query(
      "SELECT owner_id FROM workspaces WHERE id = ? FOR UPDATE", [workspaceId]
    );
    const [[board]] = await conn.query(
      "SELECT visibility FROM boards WHERE id = ? FOR UPDATE", [boardId]
    );
    const actor = await boardAccess(userId, boardId, conn);
    if (!workspace || !board || actor?.workspace_id !== workspaceId || actor.role !== "admin") {
      return false;
    }
    if (change.type === "visibility") {
      if (board.visibility !== "private" && change.visibility === "private" && !actor.is_owner) {
        await grant(conn, boardId, actor.membership_id, "admin");
      }
      await conn.query("UPDATE boards SET visibility = ? WHERE id = ?", [change.visibility, boardId]);
    } else if (change.type === "grant") {
      const { membershipId, role } = change;
      const [[target]] = await conn.query(
        "SELECT user_id, role FROM memberships WHERE id = ? AND workspace_id = ? FOR UPDATE",
        [membershipId, workspaceId]
      );
      if (!target || target.user_id === workspace.owner_id ||
          (target.role === "viewer" && role && role !== "viewer")) return false;
      if (role === null) {
        await conn.query("DELETE FROM board_members WHERE board_id = ? AND membership_id = ?",
          [boardId, membershipId]);
      } else {
        await grant(conn, boardId, membershipId, role);
      }
    } else if (change.type === "delete") {
      await conn.query("DELETE a FROM task_activities a JOIN tasks t ON t.id=a.task_id WHERE t.board_id=?", [boardId]);
      await conn.query("DELETE c FROM comments c JOIN tasks t ON t.id=c.task_id WHERE t.board_id=?", [boardId]);
      await conn.query("DELETE FROM tasks WHERE board_id=?", [boardId]);
      await conn.query("DELETE FROM boards WHERE id=?", [boardId]);
    } else if (change.type === "rename") {
      await conn.query("UPDATE boards SET name = ? WHERE id = ?", [change.name, boardId]);
    } else return false;
    return true;
  });
}

module.exports = { candidates, manage };
