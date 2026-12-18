const TOKEN_KEY = "token";
const USER_KEY = "user";
const RECENT_KEY = "recentBoards";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export function setAuth(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(RECENT_KEY);
}

function parseJwtPayload(token) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

/** Kiểm tra token tồn tại và chưa hết hạn (nếu là JWT chuẩn có trường exp). */
export function isTokenValid() {
  const token = getToken();
  if (!token || token === "null" || token === "undefined") return false;
  const payload = parseJwtPayload(token);
  if (payload && typeof payload.exp === "number" && Date.now() >= payload.exp * 1000) {
    clearAuth();
    return false;
  }
  return true;
}

export function redirectToLogin() {
  clearAuth();
  if (window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
}
