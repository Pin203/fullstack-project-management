// Địa chỉ backend: lấy từ FE/.env (VITE_API_URL), không có thì dùng localhost:3000
const API = import.meta.env.VITE_API_URL 

// Hàm dùng chung: gửi POST kèm JSON, lỗi thì ném ra để màn hình hiện thông báo
async function handle(res) {
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.message || data.error);
    error.status = res.status;
    throw error;
  }
  return data;
}
 const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

// Gửi POST kèm JSON (đăng nhập, đăng ký: chưa có token)
async function post(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(body),
  });
  return handle(res);
}
 async function put(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(body),
  });
  return handle(res);
}

// Gửi GET kèm token đã lưu lúc đăng nhập (cho các API cần đăng nhập)
async function get(path) {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  });
  return handle(res);
}
 
async function del(path) {
  const res = await fetch(`${API}${path}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  return handle(res);
}


//Workspace
export function createWorkspace(name) {
  return post("/works", { name });
}
// user
export function login(email, password) {
  return post("/users/login", { email, password });
}
 
export function register(name, email, password) {
  return post("/users/register", { name, email, password });
}
 
export function googleLogin(credential) {
  return post("/users/google", { credential });
}
 
// Dữ liệu trang chủ: workspace của tôi > project > bảng
export function getHome() {
  return get("/home");
}
export function createBoard(name, projectId) {
  return post("/boards", { id: crypto.randomUUID(), name, projectId });
}
export function getBoard(id) {
  return get(`/boards/${id}`);
}
export function getTasks(boardId) {
  return get(`/tasks?boardId=${boardId}`);
}
export function createTask(task) {
  return post("/tasks", task); // { id, title, boardId, status, position }
}
export function reorderTasks(items) {
  return put("/tasks/reorder", { items }); // [{ id, status, position }]
}
export function updateTask(id, fields) {
  return put("/tasks", { id, ...fields });
}
export function deleteTask(id) {
  return del(`/tasks/${id}`);
}
export function getMembers(boardId) {
  return get(`/boards/${boardId}/members`);
}

// MỚI: bình luận và hoạt động
export function getComments(taskId) {
  return get(`/comments?taskId=${taskId}`);
}
export function createComment(taskId, content) {
  return post("/comments", { taskId, content });
}
export function deleteComment(id) {
  return del(`/comments/${id}`);
}
export function getActivities(taskId) {
  return get(`/activities?taskId=${taskId}`);
}
// Thành viên workspace
export function getWorkspaceMembers(workspaceId) {
  return get(`/membership/${workspaceId}`);
}
export function inviteMember(email, workspaceId, role) {
  return post("/membership/invite", { email, workspaceId, role });
}
export function changeRole(membershipId, role) {
  return put(`/membership/${membershipId}`, { role });
}
export function removeMember(membershipId) {
  return del(`/membership/${membershipId}`);
}