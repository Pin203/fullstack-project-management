const { randomUUID } = require("node:crypto");
const pool = require("../config/db");
const { withTransaction } = require("../utils/withTransaction");

const defaults = [
  ["todo", "Cần làm"], ["doing", "Đang làm"],
  ["test", "Kiểm tra"], ["done", "Hoàn thành"],
];

async function seedLists(conn, boardId, names = []) {
  const rows = defaults.map(([key, label], position) => [
    randomUUID(), boardId, names[position] || label, position, key === "done", key,
  ]);
  await conn.query(
    "INSERT INTO lists (id, board_id, name, position, is_done, legacy_status) VALUES ?", [rows]
  );
}

async function getLists(boardId, db = pool, lock = false) {
  const [rows] = await db.query(
    "SELECT * FROM lists WHERE board_id = ? ORDER BY position, id" + (lock ? " FOR UPDATE" : ""),
    [boardId]
  );
  return rows;
}

// Khóa bảng trước khi thay đổi cấu trúc để tuần tự hóa các thao tác trên cùng board.
function changeLists(boardId, change) {
  return withTransaction(async (conn) => {
    const [boards] = await conn.query("SELECT id FROM boards WHERE id = ? FOR UPDATE", [boardId]);
    if (!boards.length) return { error: "Không tìm thấy bảng" };
    const lists = await getLists(boardId, conn, true);
    const error = await change(conn, lists);
    if (error) return { error };
    return { lists: await getLists(boardId, conn) };
  });
}

function createList(boardId, name) {
  return changeLists(boardId, async (conn, lists) => {
    const position = (lists.at(-1)?.position ?? -1) + 1;
    await conn.query("INSERT INTO lists (id,board_id,name,position) VALUES (?,?,?,?)",
      [randomUUID(), boardId, name, position]);
  });
}

function editList(boardId, id, { name, isDone }) {
  return changeLists(boardId, async (conn, lists) => {
    const list = lists.find((l) => l.id === id);
    if (!list) return "Cột không còn tồn tại";
    await conn.query("UPDATE lists SET name = ?, is_done = ? WHERE id = ?",
      [name ?? list.name, isDone ?? list.is_done, id]);
  });
}

function deleteList(boardId, id) {
  return changeLists(boardId, async (conn, lists) => {
    if (!lists.some((l) => l.id === id)) return "Cột không còn tồn tại";
    if (lists.length === 1) return "Bảng cần ít nhất một cột";
    const [cards] = await conn.query("SELECT id FROM tasks WHERE list_id = ? LIMIT 1 FOR UPDATE", [id]);
    if (cards.length) return "Hãy chuyển hết thẻ sang cột khác trước khi xóa";
    await conn.query("DELETE FROM lists WHERE id = ?", [id]);
  });
}

function reorderLists(boardId, ids) {
  return changeLists(boardId, async (conn, lists) => {
    const remaining = new Set(lists.map((l) => l.id));
    if (ids.length !== lists.length || !ids.every((id) => remaining.delete(id))) {
      return "Danh sách cột đã thay đổi. Hãy tải lại bảng.";
    }
    for (const [position, id] of ids.entries()) {
      await conn.query("UPDATE lists SET position = ? WHERE id = ?", [position, id]);
    }
  });
}

module.exports = { seedLists, getLists, createList, editList, deleteList, reorderLists };
