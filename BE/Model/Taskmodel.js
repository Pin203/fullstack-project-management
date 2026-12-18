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

async function createTask(id, title, boardId, assigneeId, status, position) {
  const [result] = await pool.query(
    "INSERT INTO tasks (id, title, board_id, assignee_id, status, position) VALUES (?, ?, ?, ?, ?, ?)",
    [id, title, boardId, assigneeId, status, position]
  );
  return result.insertId;
}

// Chỉ sửa trường nào được gửi lên
async function updateTask(id, fields, userId) {
  const columns = { title: "title", description: "description", assigneeId: "assignee_id" };
  const sets = [];
  const values = [];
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
  if (items.length === 0) return;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [olds] = await conn.query("SELECT id, status FROM tasks WHERE id IN (?)", [
      items.map((i) => i.id),
    ]);
    const oldStatus = Object.fromEntries(olds.map((o) => [o.id, o.status]));

    for (const t of items) {
      await conn.query("UPDATE tasks SET status = ?, position = ? WHERE id = ?", [
        t.status,
        t.position,
        t.id,
      ]);
      if (oldStatus[t.id] && oldStatus[t.id] !== t.status) {
        await logActivity(conn, t.id, userId, "moved", oldStatus[t.id], t.status);
      }
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { getTasksByBoard, createTask, updateTask, deleteTask, reorderTasks };
