import test from "node:test";
import assert from "node:assert/strict";
import { vietnamToday, deadlineStatus } from "../src/utils/deadline.js";

test("Đổi ngày vào nửa đêm giờ Việt Nam", () => {
  assert.equal(vietnamToday(new Date("2026-12-31T16:59:59Z")), "2026-12-31");
  assert.equal(vietnamToday(new Date("2026-12-31T17:00:00Z")), "2027-01-01");
});

test("Thẻ ở cột hoàn thành không báo quá hạn", () => {
  const status = (date, done = false) => deadlineStatus(date, done, "2028-03-01")?.text;
  assert.equal(status(null), undefined);
  assert.equal(status("2028-02-29"), "Quá hạn 1 ngày");
  assert.equal(status("2028-02-29", true), "Đã hoàn thành");
  assert.equal(status("2028-03-01"), "Đến hạn hôm nay");
  assert.equal(status("2028-03-02"), "Đến hạn ngày mai");
  assert.equal(status("2028-03-06"), "Còn 5 ngày");
});
