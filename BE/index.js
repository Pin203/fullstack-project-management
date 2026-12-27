const { serverError } = require("./utils/serverError");
require("dotenv").config();
const express = require("express");
const pool = require("./config/db");
const app = express();
app.disable("x-powered-by");
// Cho phép trình duyệt/frontend gọi được API
require("./config/security")(app);
// Cho phép đọc dữ liệu JSON gửi lên qua req.body
app.use(express.json({ limit: "100kb" }));
app.use(require("./Middleware/boardEvents").publishChanges);


// Mọi URL
const taskRouter = require("./Router/Taskrouter");
app.use("/api/tasks", taskRouter);
const WorkspaceRouter = require("./Router/Workspacerouter")
app.use("/api/works", WorkspaceRouter)
const boarRouter = require("./Router/Boabrrouter")
app.use("/api/boards", boarRouter)
const projectRouter = require("./Router/Projectrouter")
app.use("/api/project", projectRouter)
const membershipRouter = require("./Router/membershipRouter");
app.use("/api/membership", membershipRouter);
const userRouter = require("./Router/userRouter");
app.use("/api/users", userRouter);
const homeRouter = require("./Router/Homerouter");
app.use("/api/home", homeRouter);
app.use("/api/inbox", require("./Router/inbox"));
const commentRouter = require("./Router/commentRouter");
app.use("/api/comments", commentRouter);
const activityRouter = require("./Router/Activityrouter");
app.use("/api/activities", activityRouter);
// Không trả stack trace khi lỗi thoát khỏi handler hoặc JSON không hợp lệ.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status >= 400 && err.status < 500 && Number.isInteger(err.status)) {
    return res.status(err.status).json({ error: "Yêu cầu không hợp lệ" });
  }
  return serverError(res, err);
});

// Các lần kiểm tra đồng thời dùng chung một truy vấn khi MySQL phản hồi chậm.
let pending;
async function checkConnection() {
  pending ??= pool.query({ sql: "SELECT 1", timeout: 3000 })
    .finally(() => { pending = undefined; });
  let timer;
  try {
    await Promise.race([
      pending,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Database timeout")), 4000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

app.get("/healthz", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    await checkConnection();
    res.sendStatus(200);
  } catch {
    res.sendStatus(503);
  }
});

const PORT = process.env.PORT || 3000;
checkConnection().then(() => {
  app.listen(PORT, () => console.log("API sẵn sàng trên cổng", PORT));
}).catch((err) => {
  console.error("Không thể khởi động API. Kiểm tra kết nối MySQL.", err.code);
  process.exit(1);
});
