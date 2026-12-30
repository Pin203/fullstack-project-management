// Chạy khi đã dừng ghi dữ liệu. MySQL tự commit DDL nên phải sao lưu trước.
const { randomUUID } = require("node:crypto");
const pool = require("../config/db");
const { seedLists, getLists } = require("../Model/listModel");

function check(ok, reason) {
  if (!ok) throw new Error(reason);
}

async function migrate(conn, apply = false) {
  const rows = async (sql, values) => (await conn.query(sql, values))[0];
  const fields = await rows(`SELECT TABLE_NAME AS tbl, COLUMN_NAME AS col, COLUMN_TYPE AS kind,
    CHARACTER_SET_NAME AS charset, COLLATION_NAME AS coll, IS_NULLABLE AS nullable
    FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME IN ('tasks','boards','lists')`);
  const field = (table, column) => fields.find((f) => f.tbl === table && f.col === column);
  const board = field("boards", "id");
  const ref = field("tasks", "board_id");
  const column = field("tasks", "list_id");
  const listId = field("lists", "id");
  // Giữ nguyên collation của bảng cũ khi nâng cấp dở dang.
  const listType = listId
    ? `CHAR(36) CHARACTER SET ${listId.charset} COLLATE ${listId.coll}`
    : "CHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci";
  const hasLists = fields.some((f) => f.tbl === "lists");
  check(board && ref && field("tasks", "status") && field("tasks", "position"), "Thiếu cột của boards/tasks");
  check(/^(var)?char\(\d+\)$/i.test(board.kind) && /^\w+$/.test(board.charset) &&
    /^\w+$/.test(board.coll) && board.kind === ref.kind && board.coll === ref.coll,
    "Cần đối chiếu kiểu và collation của boards.id, tasks.board_id");
  const engines = await rows("SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('boards','tasks')");
  check(engines.every((r) => r.ENGINE === "InnoDB"), "Cần InnoDB");
  check(!hasLists || (listId?.kind === "char(36)" &&
    ["ascii", "utf8mb4"].includes(listId.charset) && /^\w+$/.test(listId.coll) &&
    field("lists", "board_id")?.kind === board.kind && ["legacy_status","board_id","is_done","position","name"].every((c) => field("lists", c))),
    "Đã có bảng lists khác cấu trúc");
  check(!column || (hasLists && column.kind === "char(36)" && column.coll === listId.coll),
    "Đã có tasks.list_id khác cấu trúc");
  check(!(await rows("SELECT t.id FROM tasks t LEFT JOIN boards b ON b.id=t.board_id WHERE b.id IS NULL LIMIT 1")).length,
    "Có thẻ thiếu board");
  const boards = await rows("SELECT id" + (field("boards","stage_names") ? ",stage_names" : "") + " FROM boards");
  for (const b of boards) {
    b.names = b.stage_names ? JSON.parse(b.stage_names) : [];
    check(Array.isArray(b.names) && b.names.every((n) => typeof n === "string" && n.length <= 100),
      "Cần kiểm tra lại stage_names");
  }
  const [{ total }] = await rows("SELECT COUNT(*) total FROM tasks");
  console.log({ boards: boards.length, tasks: total, apply });
  if (!apply) return;

  if (!hasLists) {
    await conn.query(`CREATE TABLE lists (
      id ${listType} PRIMARY KEY,
      board_id ${board.kind} CHARACTER SET ${board.charset} COLLATE ${board.coll} NOT NULL,
      name VARCHAR(100) NOT NULL,
      position INT UNSIGNED NOT NULL,
      is_done BOOLEAN NOT NULL DEFAULT FALSE,
      legacy_status VARCHAR(32) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY board_list (board_id, id),
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  }
  if (!column) await conn.query(`ALTER TABLE tasks ADD COLUMN list_id ${listType} NULL`);

  await conn.beginTransaction();
  try {
    for (const b of boards) {
      let lists = await getLists(b.id, conn);
      if (!lists.length) {
        await seedLists(conn, b.id, b.names);
        lists = await getLists(b.id, conn);
      }
      const pending = await rows("SELECT id, status FROM tasks WHERE board_id=? AND list_id IS NULL", [b.id]);
      const mapping = new Map(lists.filter((l) => l.legacy_status).map((l) => [l.legacy_status, l.id]));
      let pos = lists.at(-1).position;
      for (const task of pending) {
        const key = task.status || "todo";
        if (!mapping.has(key)) {
          const id = randomUUID();
          await conn.query("INSERT INTO lists (id,board_id,name,position) VALUES (?,?,?,?)",
            [id, b.id, key.trim().slice(0,100) || "Chưa phân loại", ++pos]);
          mapping.set(key, id);
        }
        await conn.query("UPDATE tasks SET list_id=? WHERE id=?", [mapping.get(key), task.id]);
      }
    }
    const [{ linked }] = await rows("SELECT COUNT(*) linked FROM tasks t JOIN lists l ON l.id=t.list_id AND l.board_id=t.board_id");
    check(linked === total, "Số thẻ liên kết không khớp");
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  }

  const fk = await rows(`SELECT 1 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE()
    AND TABLE_NAME='tasks' AND COLUMN_NAME='list_id' AND REFERENCED_TABLE_NAME='lists'`);
  if (!fk.length) {
    await conn.query(`ALTER TABLE tasks MODIFY list_id ${listType} NOT NULL,
      ADD CONSTRAINT fk_tasks_board_list FOREIGN KEY (board_id,list_id)
      REFERENCES lists(board_id,id) ON DELETE RESTRICT`);
  }
  console.log("Đã kiểm tra liên kết của tất cả thẻ.");
}

if (require.main === module) {
  pool.getConnection().then(async (conn) => {
    try { await migrate(conn, process.argv.includes("--apply")); }
    finally { conn.release(); }
  }).catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  }).finally(() => pool.end());
}
module.exports = { migrate };
