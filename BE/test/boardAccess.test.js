const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../config/db");
const Access = require("../Model/accessModel");
const Membership = require("../Model/membershipModel");
const { manage } = require("../Model/boardPermissions");
const { find, requireRole } = require("../Middleware/access");

test("Quyền Workspace không thay thế quyền bảng, kể cả khi mở qua thẻ và bình luận", async (t) => {
  t.mock.method(Membership, "findMembership", async () => ({ role: "admin" }));
  t.mock.method(Access, "boardOfTask", async () => "b");
  t.mock.method(Access, "boardOfComment", async () => "b");
  t.mock.method(Access, "tasksScopeInfo", async () => [{ board_id: "b" }]);
  let role;
  t.mock.method(Access, "boardAccess", async (userId, boardId) => {
    assert.equal(boardId, "b");
    return role && { role, board_id: boardId, workspace_id: "w" };
  });
  const req = { userId: "a", params: { id: "b" }, body: { id: "t", items: [{ id: "t" }] } };
  const res = { status: (code) => ({ json: () => code }) };
  for (const resolve of [
    find.board("params", "id"), find.task("body", "id"),
    find.comment("params", "id"), find.taskItems,
  ]) {
    for (const [grant, required, expected] of [
      [null, "viewer", 403], ["viewer", "member", 403],
      ["member", "admin", 403], ["member", "member", 204],
    ]) {
      role = grant;
      let status;
      const response = await requireRole(required, resolve)(req, res, () => { status = 204; });
      assert.equal(response ?? status, expected);
    }
  }
});

test("Kiểm tra lại Admin sau khi khóa và bảo vệ Owner, Viewer, người ngoài Workspace", async (t) => {
  let role = "member";
  let target;
  const writes = [];
  const conn = {
    async beginTransaction() {}, async commit() {}, async rollback() {}, release() {},
    async query(sql) {
      if (sql.startsWith("SELECT owner_id")) return [[{ owner_id: "owner" }]];
      if (sql.startsWith("SELECT visibility")) return [[{ visibility: "private" }]];
      if (sql.includes("FROM board_access")) return [[{ workspace_id: "w", role }]];
      if (sql.startsWith("SELECT user_id")) return [[target]];
      writes.push(sql);
      return [[]];
    },
  };
  t.mock.method(pool, "getConnection", async () => conn);
  const ctx = { workspaceId: "w", boardId: "b", userId: "a" };
  assert.equal(await manage(ctx, { type: "delete" }), false);
  role = "admin";
  const change = { type: "grant", membershipId: "m", role: "admin" };
  for (target of [undefined, { user_id: "owner" }, { user_id: "v", role: "viewer" }]) {
    assert.equal(await manage(ctx, change), false);
  }
  assert.deepEqual(writes, []);
  target = { user_id: "n", role: "member" };
  assert.equal(await manage(ctx, change), true);
  assert.match(writes[0], /INSERT INTO board_members/);
});
