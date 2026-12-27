const { serverError } = require("./utils/serverError");
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const app = express();
app.disable("x-powered-by");
// Cho phép trình duyệt/frontend gọi được API
app.use(cors());
// Cho phép đọc dữ liệu JSON gửi lên qua req.body
app.use(express.json({ limit: "100kb" }));
app.use(require("./Middleware/boardEvents").publishChanges);


// Test kết nối database ngay lúc khởi động
pool.query("SELECT 1")
  .then(() => console.log("Ket noi MySQL thanh cong"))
  .catch((err) => console.log("Loi ket noi:", err.message));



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

app.get("/healthz", (_req, res) => res.sendStatus(200));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server chay tai http://localhost:${PORT}`);
});