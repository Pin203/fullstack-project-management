const { test } = require("node:test");
const assert = require("node:assert/strict");
const { serverError } = require("../utils/serverError");

for (const mode of ["development", "production", undefined]) {
  test(`Log và phản hồi lỗi khi NODE_ENV = ${mode}`, (t) => {
    const previous = process.env.NODE_ENV;
    t.after(() => {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    });
    if (mode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = mode;

    const log = t.mock.method(console, "error", () => {});
    const err = Object.assign(new Error("Chi tiết nội bộ"), { code: "QA_ERROR" });
    const res = {
      req: { method: "PUT", route: { path: "/:id" } },
      status(code) { assert.equal(code, 500); return this; },
      json(body) { return body; },
    };
    assert.deepEqual(serverError(res, err), {
      error: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
    });
    const expected = { name: "Error", code: "QA_ERROR", method: "PUT", route: "/:id" };
    if (mode === "development") Object.assign(expected, { message: err.message, stack: err.stack });
    assert.deepEqual(log.mock.calls[0].arguments[1], expected);
  });
}
