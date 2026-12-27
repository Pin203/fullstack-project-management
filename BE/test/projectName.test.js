const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../Model/Projectmodel");
const { updateproject } = require("../Controller/Projectcontroller");

test("Đổi tên dự án chỉ ghi tên hợp lệ sau khi bỏ khoảng trắng hai đầu", async (t) => {
  const update = t.mock.method(model, "updateproject", async () => 1);
  const res = { status(code) { this.code = code; return this; }, json() {} };
  for (const name of ["   ", null, 123, "a".repeat(256)]) {
    await updateproject({ body: { id: "p", name } }, res);
    assert.equal(res.code, 400);
  }
  assert.equal(update.mock.callCount(), 0);
  const name = "Đ".repeat(255);
  await updateproject({ body: { id: "p", name: " " + name + " " } }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(update.mock.calls[0].arguments, [name, "p"]);
});
