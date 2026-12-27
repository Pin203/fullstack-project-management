const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const security = require("../config/security");
const env = { NODE_ENV: "production", APP_URL: "https://app.example.org", JWT_SECRET: "x".repeat(32) };

test("Production yêu cầu HTTPS và khóa đủ dài", () => {
  assert.throws(() => security(express(), { ...env, APP_URL: "http://app.example.org" }), /APP_URL/);
  assert.throws(() => security(express(), { ...env, JWT_SECRET: "" }), /JWT_SECRET/);
});

test("Giới hạn đăng ký và chỉ cho phép frontend đã cấu hình", async (t) => {
  const app = express();
  security(app, env);
  app.post("/api/users/register", (_, res) => res.sendStatus(201));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  for (let i = 0; i <= 10; i++) {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/users/register`, {
      method: "POST", headers: { Origin: i ? env.APP_URL : "https://other.example.org" },
    });
    assert.equal(res.headers.get("access-control-allow-origin"), env.APP_URL);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.status, i === 10 ? 429 : 201);
    await res.text();
  }
});
