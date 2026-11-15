import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getHome, createWorkspace, createBoard } from "../api";
import { filterWorkspaces } from "../utils/search";
import Sidebar from "../components/Sidebar";

const roles = {
  admin: { label: "Quản lí", style: "border-neon/50 text-neon" },
  member: { label: "Thành viên", style: "border-line text-ink" },
  viewer: { label: "Chỉ xem", style: "border-line text-dim" },
};

// Màu dải trên của thẻ bảng, xoay vòng theo thứ tự
const covers = ["bg-neon/15", "bg-magenta/15", "bg-ink/10", "bg-dim/20"];

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem("recentBoards")) || [];
  } catch {
    return [];
  }
}

// Thẻ một bảng: dải màu, tên, thanh tiến độ
function BoardTile({ board, index, onOpen }) {
  const percent = board.total ? Math.round((board.done / board.total) * 100) : 0;

  return (
    <Link
      to={`/boards/${board.id}`}
      onClick={() => onOpen(board)}
      className="block border border-line bg-panel transition-colors hover:border-neon/60 focus-visible:outline-2 focus-visible:outline-neon"
    >
      <div className={`h-14 ${covers[index % covers.length]}`} />
      <div className="p-3">
        <p className="truncate text-sm font-semibold">{board.name}</p>
        <div className="mt-3 h-1 bg-line">
          <div className="h-full bg-neon" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1.5 font-mono text-xs text-dim">
          {board.done}/{board.total} hoàn thành
        </p>
      </div>
    </Link>
  );
}

function Workspaces() {
  const [workspaces, setWorkspaces] = useState(null); // null = đang tải
  const [error, setError] = useState("");
  const [recent, setRecent] = useState(getRecent);
  const navigate = useNavigate();

  // Từ khóa tìm kiếm đọc từ địa chỉ (?q=...), do ô tìm kiếm ở Header ghi vào
  const [params] = useSearchParams();
  const query = params.get("q") || "";

  // Lấy dữ liệu thật từ backend khi mở trang
  useEffect(() => {
    getHome()
      .then(setWorkspaces)
      .catch((err) => {
        if (err.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError(err.message);
        }
      });
  }, [navigate]);

  // Ghi nhớ bảng vừa mở để hiện ở mục "Đã xem gần đây"
  function remember(board) {
    const next = [board, ...recent.filter((b) => b.id !== board.id)].slice(0, 3);
    setRecent(next);
    try {
      localStorage.setItem("recentBoards", JSON.stringify(next));
    } catch {
      // Bỏ qua nếu trình duyệt chặn
    }
  }

  // Tạo workspace rồi tải lại danh sách (không cần tải lại cả trang)
  function handleCreateWorkspace() {
    const name = prompt("Nhập tên Không gian làm việc mới:");
    if (!name || !name.trim()) return;

    createWorkspace(name.trim())
      .then(() => getHome())
      .then(setWorkspaces)
      .catch((err) => alert(err.message));
  }

  if (error) {
    return <p className="font-mono text-sm text-magenta">{error}</p>;
  }
  if (workspaces === null) {
    return <p className="text-sm text-dim">Đang tải...</p>;
  }
  if (workspaces.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">Bảng của bạn</h1>
        <p className="mt-3 text-sm text-ink">Bạn chưa thuộc workspace nào.</p>
        <p className="mt-1 text-sm text-dim">
          Tạo một workspace, hoặc nhờ quản lí mời bạn bằng email.
        </p>
        <button
          type="button"
          onClick={handleCreateWorkspace}
          className="chamfer mt-5 bg-neon px-5 py-2.5 text-sm font-bold text-void transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none"
        >
          Tạo workspace
        </button>
      </div>
    );
  }

  // Lọc bảng theo từ khóa (hàm lọc nằm ở utils/search.js)
  const q = query.trim();
  const visible = filterWorkspaces(workspaces, q);

  return (
    <div className="grid gap-8 md:grid-cols-[240px_1fr]">
      {/* 1. SIDEBAR BÊN TRÁI (UX Trello - UI Cyberpunk) */}
      <aside className="hidden space-y-6 md:sticky md:top-20 md:flex md:flex-col md:self-start">
        <Sidebar workspaces={workspaces} onCreateWorkspace={handleCreateWorkspace} />
      </aside>

      {/* 2. NỘI DUNG CHÍNH BÊN PHẢI */}
      <div className="min-w-0 space-y-10">
        <h1 className="text-2xl font-semibold">Bảng của bạn</h1>
        <button type="button" onClick={handleCreateWorkspace}
          className="font-mono text-xs text-neon hover:underline md:hidden">
          + Thêm
        </button>
        {/* Đã xem gần đây */}
        {!q && recent.length > 0 && (
          <section>
            <h2 className="mb-3 font-mono text-xs uppercase text-dim">Đã xem gần đây</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((board, i) => (
                <BoardTile key={board.id} board={board} index={i} onOpen={remember} />
              ))}
            </div>
          </section>
        )}

        {/* CÁC KHÔNG GIAN LÀM VIỆC CỦA BẠN */}
        <div className="space-y-10">
          <h2 className="font-mono text-xs uppercase tracking-wider text-dim">
            Các không gian làm việc của bạn
          </h2>

          {visible.map((ws) => {
            const canCreate = ws.role !== "viewer";
            return (
              <section
                key={ws.id}
                id={`ws-${ws.id}`}
                className="scroll-mt-20 border-b border-line pb-8 last:border-none"
              >
                {/* Workspace Header + Nút hành động nhanh (Bảng, Thành viên, Cài đặt) */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="chamfer flex h-9 w-9 shrink-0 items-center justify-center bg-neon/15 font-mono text-sm font-semibold text-neon">
                      {ws.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-ink">{ws.name}</h2>
                      <p className="font-mono text-xs text-dim">{ws.members} thành viên</p>
                    </div>
                    <span
                      className={`ml-2 shrink-0 border px-2 py-0.5 font-mono text-[11px] ${roles[ws.role].style}`}
                    >
                      {roles[ws.role].label}
                    </span>
                  </div>

                  {/* Thanh nút hành động nhanh kiểu Trello (chưa nối chức năng) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button className="border border-line bg-panel px-3 py-1.5 font-mono text-xs text-ink transition-colors hover:border-neon hover:text-neon">
                      📋 Bảng
                    </button>
                  <Link
  to={`/workspaces/${ws.id}/members`}
  className="border border-line bg-panel px-3 py-1.5 font-mono text-xs text-ink transition-colors hover:border-neon hover:text-neon"
>
  👥 Thành viên ({ws.members})
</Link>
                    <button className="border border-line bg-panel px-3 py-1.5 font-mono text-xs text-ink transition-colors hover:border-neon hover:text-neon">
                      ⚙️ Cài đặt
                    </button>
                  </div>
                </div>

                {!q && ws.projects.length === 0 && (
                  <p className="mt-4 text-sm text-dim">Chưa có project nào trong workspace này.</p>
                )}

                {/* Danh sách Project và Board */}
                {ws.projects.map((p) => (
                  <div key={p.id} className="mt-6">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {p.boards.map((board, i) => (
                        <BoardTile key={board.id} board={board} index={i} onOpen={remember} />
                      ))}
                      {canCreate && !q && (
                        <button
                          type="button"
                          onClick={() => {
                            const name = prompt("Nhập tên bảng mới:");
                            if (!name || !name.trim()) return;

                            createBoard(name.trim(), p.id)
                              .then(() => getHome())
                              .then(setWorkspaces)
                              .catch((err) => alert(err.message));
                          }}
                          className="grid min-h-32 place-items-center border border-dashed border-line bg-panel/30 text-sm text-dim transition-colors hover:border-neon hover:text-neon focus-visible:outline-2 focus-visible:outline-neon"
                        >
                          + Tạo bảng mới
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </section>
            );
          })}
        </div>

        {q && visible.length === 0 && (
          <p className="text-sm text-dim">Không có bảng nào khớp với "{query}".</p>
        )}
      </div>
    </div>
  );
}

export default Workspaces;