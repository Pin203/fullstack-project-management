import { getToken, redirectToLogin } from "./utils/auth";

// Địa chỉ backend: lấy từ FE/.env (VITE_API_URL), không có thì dùng localhost:3000/api
const API = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/+$/, "");

const PUBLIC_AUTH_PATHS = new Set(["/users/login", "/users/register", "/users/google"]);

async function parseBody(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token && token !== "null" && token !== "undefined") {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });

  const data = await parseBody(res);
  if (!res.ok) {
    if (res.status === 401 && !PUBLIC_AUTH_PATHS.has(path)) {
      redirectToLogin();
    }
    const error = new Error(data.message || data.error || `Lỗi máy chủ (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}

const get = (path) => request(path);
const post = (path, body) => request(path, { method: "POST", body: JSON.stringify(body) });
const put = (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) });
const del = (path) => request(path, { method: "DELETE" });

// Workspace
export function createWorkspace(name) {
  return post("/works", { name });
}
export function deleteWorkspace(id) {
  return del(`/works/${encodeURIComponent(id)}`);
}

// User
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

export function createBoard(name, projectId, visibility = "private") {
  return post("/boards", { id: crypto.randomUUID(), name, projectId, visibility });
}

const boardPath = (id) => `/boards/${encodeURIComponent(id)}`;
export const getBoardAccess = (id) => get(`${boardPath(id)}/access`);
export const grantBoardAccess = (id, membershipId, role) =>
  put(`${boardPath(id)}/access`, { membershipId, role });
export const setBoardVisibility = (id, visibility) =>
  put(`${boardPath(id)}/visibility`, { visibility });
export const deleteBoard = (id) => del(boardPath(id));

export function getBoard(id) {
  return get(`/boards/${encodeURIComponent(id)}`);
}

const listPath = (boardId) => `/boards/${encodeURIComponent(boardId)}/lists`;
export const getLists = (boardId) => get(listPath(boardId));
export const createList = (boardId, name) => post(listPath(boardId), { name });
export const editList = (boardId, id, fields) => put(`${listPath(boardId)}/${id}`, fields);
export const deleteList = (boardId, id) => del(`${listPath(boardId)}/${id}`);
export const reorderLists = (boardId, ids) => put(`${listPath(boardId)}/order`, { ids });

export function getTasks(boardId) {
  return get(`/tasks?boardId=${encodeURIComponent(boardId)}`);
}

export function createTask(task) {
  return post("/tasks", task); // { id, title, boardId, listId, position }
}

export function reorderTasks(items) {
  return put("/tasks/reorder", { items }); // [{ id, listId, position }]
}

export function updateTask(id, fields) {
  return put("/tasks", { id, ...fields });
}

export function deleteTask(id) {
  return del(`/tasks/${encodeURIComponent(id)}`);
}

export function getMembers(boardId) {
  return get(`/boards/${encodeURIComponent(boardId)}/members`);
}

// Bình luận và hoạt động
export function getComments(taskId) {
  return get(`/comments?taskId=${encodeURIComponent(taskId)}`);
}

export function createComment(taskId, content) {
  return post("/comments", { taskId, content });
}

export function deleteComment(id) {
  return del(`/comments/${encodeURIComponent(id)}`);
}

export function getActivities(taskId) {
  return get(`/activities?taskId=${encodeURIComponent(taskId)}`);
}

// Thành viên workspace
export function getWorkspaceMembers(workspaceId) {
  return get(`/membership/${encodeURIComponent(workspaceId)}`);
}

export function inviteMember(email, workspaceId, role) {
  return post("/membership/invite", { email, workspaceId, role });
}

export function transferOwner(membershipId) {
  return put(`/membership/${encodeURIComponent(membershipId)}/owner`, {});
}

export function changeRole(membershipId, role) {
  return put(`/membership/${encodeURIComponent(membershipId)}`, { role });
}

export function removeMember(membershipId) {
  return del(`/membership/${encodeURIComponent(membershipId)}`);
}

export function acceptInvitation(token) {
  return post("/membership/accept-invitation", { token });
}

export function checklist(id) {
  const path = `/tasks/${encodeURIComponent(id)}/checklist`;
  return {
    list: () => get(path),
    add: (title) => post(path, { title }),
    edit: (item, fields) => put(`${path}/${item}`, fields),
    remove: (item) => del(`${path}/${item}`),
  };
}

export const getProfile = () => get("/users/me");
export const saveProfile = (fields) => put("/users/me", fields);
export const getAvatar = (id) => get(`/users/${encodeURIComponent(id)}/avatar`);
