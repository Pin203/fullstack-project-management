const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../config/db");
const { deleteproject } = require("../Controller/Projectcontroller");

for (const concurrent of [false, true]) {
  test(concurrent ? "Khóa ngoại chặn xóa dự án trả 409" : "Không xóa dự án có bảng", async (t) => {
    const calls = [];
    const conn = {
      async beginTransaction() {},
      async query(sql) {
        if (sql.includes("FROM workspaces")) return [[{ id: "w" }]];
        if (sql.startsWith("SELECT") && sql.includes("FROM projects")) return [[{ target: 1 }, { target: 0 }]];
        if (sql.includes("FROM boards")) return [concurrent ? [] : [{ id: "b" }]];
        if (sql.startsWith("DELETE")) {
          calls.push("delete");
          throw Object.assign(new Error(), { code: "ER_ROW_IS_REFERENCED_2" });
        }
        throw new Error(sql);
      },
      async rollback() { calls.push("rollback"); },
      release() { calls.push("release"); },
    };
    t.mock.method(pool, "getConnection", async () => conn);
    const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await deleteproject({ params: { id: "p" }, workspaceId: "w" }, res);
    assert.equal(res.code, 409);
    assert.match(res.body.message, /bảng/);
    assert.deepEqual(calls, concurrent ? ["delete", "rollback", "release"] : ["rollback", "release"]);
  });
}
