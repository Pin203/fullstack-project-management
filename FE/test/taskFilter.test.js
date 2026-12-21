import test from "node:test";
import assert from "node:assert/strict";
import { matchesTask } from "../src/utils/taskFilter.js";

test("Kết hợp tìm không dấu, người nhận, nhãn và hạn", () => {
  const task = { title: "Đăng ký", labels: ["bug"], dueDate: "2026-01-02" };
  const filter = { query: "dang KY", label: "bug", person: "unassigned", due: "late" };
  assert.ok(matchesTask(task, filter, false, "2026-01-03"));
  assert.ok(!matchesTask(task, filter, true, "2026-01-03"));
  assert.ok(!matchesTask(task, { ...filter, person: "other" }, false, "2026-01-03"));
});
