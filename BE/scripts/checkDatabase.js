const required = {
  users: "id name email password created_at avatar",
  workspaces: "id name created_at owner_id",
  memberships: "id user_id workspace_id role",
  invitations: "id email workspace_id role invited_by created_at",
  projects: "id name workspace_id",
  boards: "id name project_id visibility",
  board_members: "board_id membership_id role created_at",
  lists: "id board_id name position is_done legacy_status created_at",
  tasks: "id title status board_id assignee_id created_at position description list_id due_date start_date assignment_notice assigned_at labels",
  task_checklist: "id task_id title done",
  comments: "id content task_id user_id created_at",
  task_activities: "id task_id user_id type from_value to_value created_at",
  board_access: "board_id workspace_id user_id membership_id is_owner role",
};

async function checkDatabase(pool) {
  const missing = [];
  for (const [table, fields] of Object.entries(required)) {
    try {
      const [, columns] = await pool.query("SELECT * FROM ?? LIMIT 0", [table]);
      const names = new Set(columns.map((col) => col.name));
      for (const field of fields.split(" ")) {
        if (!names.has(field)) missing.push(table + "." + field);
      }
    } catch (err) {
      if (err.code !== "ER_NO_SUCH_TABLE") throw err;
      missing.push(table);
    }
  }
  return missing;
}

if (require.main === module) {
  const pool = require("../config/db");
  checkDatabase(pool).then((missing) => {
    if (missing.length) {
      console.error("Thiếu bảng, view hoặc cột:", missing.join(", "));
      process.exitCode = 1;
    } else {
      console.log("Đã kiểm tra đủ 12 bảng và board_access cùng các cột cần thiết.");
    }
  }).catch((err) => {
    console.error("Không kiểm tra được database:", err.code);
    process.exitCode = 1;
  }).finally(() => pool.end());
}
module.exports = checkDatabase;
