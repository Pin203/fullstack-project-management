const RECENT_KEY = "recentBoards";

export const BOARD_COVERS = [
  "bg-gradient-to-r from-neon/25 via-neon/10 to-transparent border-b border-neon/25",
  "bg-gradient-to-r from-magenta/25 via-magenta/10 to-transparent border-b border-magenta/25",
  "bg-gradient-to-r from-amber/25 via-amber/10 to-transparent border-b border-amber/25",
  "bg-gradient-to-r from-emerald/25 via-emerald/10 to-transparent border-b border-emerald/25",
];

export function getRecentBoards() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveRecentBoard(board) {
  const item = {
    id: board.id,
    name: board.name,
    done: board.done ?? 0,
    total: board.total ?? 0,
  };
  const next = [item, ...getRecentBoards().filter((b) => b.id !== board.id)].slice(0, 3);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
  return next;
}

/** Đồng bộ lại danh sách bảng gần đây với dữ liệu mới nhất từ server (loại bỏ bảng đã xóa). */
export function syncRecentBoards(workspaces) {
  const allBoards = new Map();
  for (const ws of workspaces) {
    for (const p of ws.projects ?? []) {
      for (const b of p.boards ?? []) {
        allBoards.set(b.id, b);
      }
    }
  }
  const synced = getRecentBoards()
    .map((item) => allBoards.get(item.id))
    .filter(Boolean)
    .map((b) => ({
      id: b.id,
      name: b.name,
      done: b.done ?? 0,
      total: b.total ?? 0,
    }));
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(synced));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
  return synced;
}
