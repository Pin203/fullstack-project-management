const { getLists } = require("./listModel");
const { withTransaction } = require("../utils/withTransaction");
const pool = require("../config/db");
const { logActivity } = require("./Activitymodel");

async function getTasksByBoard(boardId) {
  const [rows] = await pool.query(
    `SELECT t.*, u.name AS assignee_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assignee_id
     WHERE t.board_id = ?
     ORDER BY t.position`,
    [boardId]
  );
  return rows;
}

// listId quyết định cột. Client cũ vẫn có thể gửi mã của bốn cột ban đầu.
function destination(lists, { listId, status }) {
  return lists.find((l) => listId === undefined
    ? l.legacy_status && l.legacy_status === status
    : l.id === listId);
}

function legacyStatus(list) {
  if (list.is_done) return "done";
  return list.legacy_status && list.legacy_status !== "done" ? list.legacy_status : "todo";
}

async function createTask(id, title, boardId, assigneeId, status, position, listId) {
  return withTransaction(async (conn) => {
    const list = destination(await getLists(boardId, conn, true), { listId, status });
    if (!list || !Number.isSafeInteger(position) || position < 0) return false;
    await conn.query(
      "INSERT INTO tasks (id, title, board_id, assignee_id, status, position, list_id, assignment_notice, assigned_at) VALUES (?, ?, ?, ?, ?, ?, ?, IF(? IS NULL,NULL,UUID()),NOW(3))",
      [id, title, boardId, assigneeId, legacyStatus(list), position, list.id, assigneeId]
    );
    return true;
  });
}

// Chỉ sửa trường nào được gửi lên
async function updateTask(id, fields, userId) {
  const columns = { title: "title", description: "description", assigneeId: "assignee_id" };
  const sets = [];
  const values = [];
  // So sánh với người cũ trước khi gán assignee_id trong cùng UPDATE.
  if (fields.assigneeId !== undefined) {
    sets.push("assignment_notice = IF(assignee_id <=> ?, assignment_notice, IF(? IS NULL,NULL,UUID()))");
    sets.push("assigned_at = IF(assignee_id <=> ?, assigned_at, NOW(3))");
    values.push(fields.assigneeId, fields.assigneeId, fields.assigneeId);
  }
  for (const [key, col] of Object.entries(columns)) {
    if (fields[key] !== undefined) {
      sets.push(`${col} = ?`);
      values.push(fields[key]);
    }
  }
  if (sets.length === 0) return 0;

  let oldTitle = null;
  if (fields.title !== undefined) {
    const [rows] = await pool.query("SELECT title FROM tasks WHERE id = ?", [id]);
    oldTitle = rows[0]?.title ?? null;
  }

  const [result] = await pool.query(
    `UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`,
    [...values, id]
  );
  if (result.affectedRows && oldTitle !== null && oldTitle !== fields.title) {
    await logActivity(pool, id, userId, "renamed", oldTitle, fields.title);
  }
  return result.affectedRows;
}

async function deleteTask(id) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM comments WHERE task_id = ?", [id]);
    await conn.query("DELETE FROM task_activities WHERE task_id = ?", [id]);
    const [result] = await conn.query("DELETE FROM tasks WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      await conn.rollback();
      return 0;
    }

    await conn.commit();
    return result.affectedRows;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// Cập nhật nhiều thẻ sau kéo thả, ghi log khi đổi cột
async function reorderTasks(items, userId) {
  return withTransaction(async (conn) => {
    const ids = items.map((item) => item.id);
    const [boards] = await conn.query("SELECT DISTINCT board_id FROM tasks WHERE id IN (?)", [ids]);
    if (boards.length !== 1) return false;
    const boardId = boards[0].board_id;
    const lists = await getLists(boardId, conn, true);
    const [old] = await conn.query(
      "SELECT id, list_id FROM tasks WHERE board_id = ? AND id IN (?) FOR UPDATE", [boardId, ids]
    );
    const origins = new Map(old.map((t) => [t.id, lists.find((l) => l.id === t.list_id)]));
    const moves = items.map((item) => ({
      ...item, from: origins.get(item.id), to: destination(lists, item),
    }));
    if (moves.some(({ from, to, position }) =>
      !from || !to || !Number.isSafeInteger(position) || position < 0)) return false;

    for (const { id, from, to, position } of moves) {
      await conn.query("UPDATE tasks SET list_id = ?, status = ?, position = ? WHERE id = ?",
        [to.id, legacyStatus(to), position, id]);
      if (from.id !== to.id) {
        await logActivity(conn, id, userId, "moved", from.name, to.name);
      }
    }
    return true;
  });
}

module.exports = { getTasksByBoard, createTask, updateTask, deleteTask, reorderTasks };
