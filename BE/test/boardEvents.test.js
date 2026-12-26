const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const pool = require("../config/db");
const { subscribe, publishChanges } = require("../Middleware/boardEvents");

test("Luồng chỉ báo thay đổi cùng bảng và đóng khi bị thu hồi quyền", async (t) => {
  let allowed = true;
  t.mock.method(pool, "query", async () => [allowed ? [{ role: "member" }] : []]);
  const stream = new EventEmitter();
  const messages = [];
  stream.set = () => {};
  stream.write = (value) => messages.push(value);
  stream.end = (value) => {
    stream.write(value);
    stream.emit("close");
  };
  subscribe({ boardId: "a", userId: "u", role: "member" }, stream);
  t.after(() => stream.emit("close"));
  async function change(boardId, statusCode) {
    const res = new EventEmitter();
    res.statusCode = statusCode;
    publishChanges({ path: "/api/tasks", method: "PUT", boardId }, res, () => {});
    res.emit("finish");
    await new Promise((resolve) => setImmediate(resolve));
  }
  await change("b", 200);
  await change("a", 403);
  assert.deepEqual(messages, ["data: ready\n\n"]);
  await change("a", 200);
  assert.equal(messages.at(-1), "data: refresh\n\n");
  allowed = false;
  await change("a", 200);
  assert.equal(messages.at(-1), "data: revoked\n\n");
  await change("a", 200);
  assert.equal(messages.length, 3);
});
