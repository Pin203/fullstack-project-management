const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../config/db");
const { changeMembership, transferOwner } = require("../Model/membershipModel");
const { createInvitation, acceptInvitation } = require("../Model/Invitationmodel");

test("Quyền Owner được kiểm tra sau khi khóa workspace", async (t) => {
  const writes = [];
  let owner = "binh";
  const roles = { binh: "admin", nam: "admin", hung: "admin", an: "member" };
  const conn = {
    async beginTransaction() {}, async commit() {}, async rollback() {}, release() {},
    async query(sql, args) {
      if (sql.startsWith("SELECT owner_id")) {
        assert.match(sql, /FOR UPDATE/);
        return [[{ owner_id: owner }]];
      }
      if (sql.startsWith("SELECT user_id, role")) {
        return [[{ user_id: args[0], role: roles[args[0]] }]];
      }
      if (sql.startsWith("SELECT role")) return [[{ role: roles[args[1]] }]];
      if (sql.startsWith("UPDATE workspaces")) owner = args[0];
      writes.push(sql);
      return [[]];
    },
  };
  t.mock.method(pool, "getConnection", async () => conn);
  t.mock.method(pool, "query", async () => [[{ workspace_id: "w" }]]);
  const invite = { workspaceId: "w", role: "admin", invitedBy: "nam" };
  assert.equal(await createInvitation(invite), "forbidden");
  assert.equal(await acceptInvitation(invite, "an"), "invalid");
  assert.equal(await changeMembership("binh", "binh", null), "forbidden");
  assert.equal(await changeMembership("hung", "nam", "member"), "forbidden");
  assert.equal(await changeMembership("hung", "nam", null), "forbidden");
  assert.equal(await changeMembership("an", "nam", "admin"), "forbidden");
  assert.equal(await transferOwner("an", "binh"), "invalid");
  assert.equal(await transferOwner("hung", "nam"), "forbidden");
  assert.deepEqual(writes, []);
  assert.equal(await transferOwner("nam", "binh"), "ok");
  assert.equal(await transferOwner("hung", "binh"), "forbidden");
  assert.equal(await changeMembership("binh", "nam", "member"), "ok");
  assert.equal(await changeMembership("hung", "hung", "viewer"), "ok");
  assert.equal(await changeMembership("an", "hung", "viewer"), "ok");
});
