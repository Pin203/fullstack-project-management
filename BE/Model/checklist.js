const pool = require("../config/db");

async function list(taskId) {
  const [rows] = await pool.query(
    "SELECT id, title, done FROM task_checklist WHERE task_id=? ORDER BY id", [taskId]
  );
  return rows;
}

async function add(taskId, title) {
  await pool.query("INSERT INTO task_checklist(task_id,title) VALUES (?,?)", [taskId, title]);
}

async function change(taskId, id, patch) {
  const where = " WHERE task_id=? AND id=?";
  const [result] = patch === null
    ? await pool.query("DELETE FROM task_checklist" + where, [taskId, id])
    : await pool.query("UPDATE task_checklist SET ?" + where, [patch, taskId, id]);
  return result.affectedRows;
}

module.exports = { list, add, change };
