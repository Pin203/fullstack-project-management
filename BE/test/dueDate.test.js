const test = require("node:test");
const assert = require("node:assert/strict");
const { validDueDate } = require("../utils/dueDate");

test("Cho phép gỡ hạn và ngày hợp lệ, từ chối ngày tự chuyển tháng", () => {
  for (const date of [null, "2028-02-29", "2026-12-31"]) assert.equal(validDueDate(date), true);
  for (const date of ["", 1, {}, "2025-02-29", "2026-04-31", "2026-13-01", "0000-01-01",
    "2026-01-01T00:00:00Z"]) assert.equal(validDueDate(date), false);
});
