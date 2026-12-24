const RECENT_KEY = "recentBoards";

export const BOARD_COVERS = [
  "bg-gradient-to-r from-neon/25 via-neon/10 to-transparent border-b border-neon/25",
  "bg-gradient-to-r from-magenta/25 via-magenta/10 to-transparent border-b border-magenta/25",
  "bg-gradient-to-r from-amber/25 via-amber/10 to-transparent border-b border-amber/25",
  "bg-gradient-to-r from-emerald/25 via-emerald/10 to-transparent border-b border-emerald/25",
];

// Chỉ lưu mã bảng. Tên và tiến độ luôn lấy từ danh sách đã lọc quyền.
function recentIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(raw) ? raw.map((item) => item?.id ?? item) : [];
  } catch {
    return [];
  }
}

function storeIds(ids) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

export function saveRecentBoard(board) {
  storeIds([board.id, ...recentIds().filter((id) => id !== board.id)].slice(0, 3));
}

export function syncRecentBoards(workspaces) {
  const allBoards = new Map();
  for (const ws of workspaces) {
    for (const p of ws.projects ?? []) {
      for (const b of p.boards ?? []) allBoards.set(b.id, b);
    }
  }
  const synced = recentIds().map((id) => allBoards.get(id)).filter(Boolean);
  storeIds(synced.map((board) => board.id));
  return synced;
}
