import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { createBoard, createWorkspace, getHome, deleteWorkspace } from "../api";
import { ConfirmModal, PromptModal } from "../components/DialogModal";
import { ClockIcon, PlusIcon, SearchIcon } from "../components/Icons";
import WorkspaceMenu from "../components/WorkspaceMenu";
import Sidebar from "../components/Sidebar";
import {
  BOARD_COVERS,
  saveRecentBoard,
  syncRecentBoards,
} from "../utils/recent";
import { filterWorkspaces } from "../utils/search";

const roles = {
  admin: { label: "Quản lí", style: "border-neon/50 bg-neon/10 text-neon" },
  member: { label: "Thành viên", style: "border-line bg-elevated text-ink" },
  viewer: { label: "Chỉ xem", style: "border-line bg-void text-dim" },
};

function BoardTile({ board, index, onOpen }) {
  const total = board.total ?? 0;
  const done = board.done ?? 0;
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <Link
      to={`/boards/${board.id}`}
      onClick={() => onOpen(board)}
      className="group block overflow-hidden border border-line bg-panel transition-all hover:-translate-y-0.5 hover:border-neon/60 hover:shadow-glow-sm focus-visible:outline-2 focus-visible:outline-neon"
    >
      <div className={`relative h-14 ${BOARD_COVERS[index % BOARD_COVERS.length]}`}>
        <span className="absolute right-3 top-2.5 font-mono text-[11px] font-semibold text-ink/80">
          {percent}%
        </span>
      </div>
      <div className="p-3.5">
        <p className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-neon">
          {board.name}
        </p>
        <div className="mt-3 h-1.5 overflow-hidden bg-line">
          <div
            className={`h-full transition-all ${percent === 100 ? "bg-emerald" : "bg-neon"
              }`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-dim">
          {done}/{total} hoàn thành
        </p>
      </div>
    </Link>
  );
}

function Workspaces() {
  const [workspaces, setWorkspaces] = useState(null);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState([]);
  const [query, setQuery] = useState("");

  // Modal state: { type: "workspace" } | { type: "board", projectId: string, wsName: string } | null
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  useEffect(() => {
    let alive = true;
    getHome()
      .then((data) => {
        if (!alive) return;
        setWorkspaces(data);
        setRecent(syncRecentBoards(data));
      })
      .catch((err) => alive && setError(err.message));

    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    if (!workspaces) return { wsCount: 0, boardCount: 0, done: 0, total: 0 };
    let boardCount = 0;
    let done = 0;
    let total = 0;
    for (const ws of workspaces) {
      for (const p of ws.projects ?? []) {
        for (const b of p.boards ?? []) {
          boardCount += 1;
          done += b.done ?? 0;
          total += b.total ?? 0;
        }
      }
    }
    return { wsCount: workspaces.length, boardCount, done, total };
  }, [workspaces]);

  function remember(board) {
    saveRecentBoard(board);
  }

  async function refreshHome() {
    const data = await getHome();
    setWorkspaces(data);
    setRecent(syncRecentBoards(data));
  }

  if (error) {
    return (
      <div className="border border-magenta/40 bg-magenta/10 p-4 font-mono text-sm text-magenta">
        {error}
      </div>
    );
  }

  if (workspaces === null) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse bg-panel" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse border border-line bg-panel/60" />
          ))}
        </div>
      </div>
    );
  }

  if (workspaces.length === 0) {
    return (
      <>
        <div className="mx-auto max-w-lg border border-line bg-panel p-8 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-neon">
            // Bắt đầu
          </p>
          <h1 className="mt-2 text-2xl font-semibold">Bạn chưa có không gian làm việc</h1>
          <p className="mt-2 text-sm text-dim">
            Tạo một workspace mới để lập bảng công việc, hoặc nhờ quản lí mời bạn bằng email.
          </p>
          <button
            type="button"
            onClick={() => setModal({ type: "workspace" })}
            className="chamfer mt-6 inline-flex items-center gap-2 bg-neon px-5 py-2.5 text-sm font-bold text-void transition-colors hover:bg-white focus-visible:bg-white focus-visible:outline-none"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Tạo workspace đầu tiên</span>
          </button>
        </div>

        <PromptModal
          open={modal?.type === "workspace"}
          title="Tạo không gian làm việc mới"
          description="Nhóm các dự án và bảng công việc của một team vào cùng một nơi."
          label="Tên workspace"
          placeholder="Ví dụ: Đội phát triển sản phẩm"
          onClose={() => setModal(null)}
          onSubmit={async (name) => {
            await createWorkspace(name);
            await refreshHome();
          }}
        />
      </>
    );
  }

  const q = query.trim();
  const visible = filterWorkspaces(workspaces, q);

  return (
    <>
      <div className="grid gap-8 md:grid-cols-[250px_1fr]">
        <Sidebar
          workspaces={workspaces}
          onCreateWorkspace={() => setModal({ type: "workspace" })}
        />

        <div className="min-w-0 space-y-8">
          {/* Thanh tiêu đề + tóm tắt nhanh */}
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-neon">
                // Trung tâm điều phối
              </p>
              <h1 className="mt-1 text-2xl font-semibold">Bảng của bạn</h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Lọc bảng tại đây..."
                  className="w-48 border border-line bg-panel py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-dim/60 focus:border-neon focus:outline-none sm:w-56"
                />
              </div>
              <button
                type="button"
                onClick={() => setModal({ type: "workspace" })}
                className="chamfer inline-flex items-center gap-1.5 bg-neon px-3.5 py-1.5 text-xs font-bold text-void transition-colors hover:bg-white md:hidden"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Workspace</span>
              </button>
            </div>
          </div>

          {/* Thống kê tổng quan */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="border border-line bg-panel/70 p-3.5">
              <p className="font-mono text-[11px] uppercase text-dim">Workspaces</p>
              <p className="mt-1 font-mono text-xl font-bold text-ink">{stats.wsCount}</p>
            </div>
            <div className="border border-line bg-panel/70 p-3.5">
              <p className="font-mono text-[11px] uppercase text-dim">Tổng số bảng</p>
              <p className="mt-1 font-mono text-xl font-bold text-neon">{stats.boardCount}</p>
            </div>
            <div className="border border-line bg-panel/70 p-3.5">
              <p className="font-mono text-[11px] uppercase text-dim">Thẻ hoàn thành</p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald">
                {stats.done}
                <span className="text-sm font-normal text-dim">/{stats.total}</span>
              </p>
            </div>
          </div>

          {/* Đã xem gần đây */}
          {!q && recent.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-dim">
                <ClockIcon className="h-3.5 w-3.5 text-neon" />
                <span>Đã xem gần đây</span>
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {recent.map((board, i) => (
                  <BoardTile key={board.id} board={board} index={i} onOpen={remember} />
                ))}
              </div>
            </section>
          )}

          {/* Danh sách workspace */}
          <div className="space-y-10">
            <h2 className="font-mono text-xs uppercase tracking-wider text-dim">
              Các không gian làm việc của bạn
            </h2>

            {visible.map((ws) => {
              const canCreate = ws.role !== "viewer";
              const roleMeta = roles[ws.role] ?? roles.viewer;
              return (
                <section
                  key={ws.id}
                  id={`ws-${ws.id}`}
                  className="scroll-mt-20 border-b border-line pb-8 last:border-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="chamfer flex h-10 w-10 shrink-0 items-center justify-center bg-neon/15 font-mono text-sm font-semibold text-neon">
                        {ws.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-lg font-semibold text-ink">
                            {ws.name}
                          </h3>
                          <span
                            className={`shrink-0 border px-2 py-0.5 font-mono text-[11px] ${roleMeta.style}`}
                          >
                            {ws.isOwner ? "Chủ sở hữu" : roleMeta.label}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-dim">
                          {ws.members} thành viên
                        </p>
                      </div>
                    </div>

                    <WorkspaceMenu ws={ws} onDelete={setDeleting} />
                  </div>

                  {!q && (ws.projects ?? []).length === 0 && (
                    <p className="mt-4 text-sm text-dim">
                      Chưa có project nào trong workspace này.
                    </p>
                  )}

                  {(ws.projects ?? []).map((p) => (
                    <div key={p.id} className="mt-5">
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {(p.boards ?? []).map((board, i) => (
                          <BoardTile
                            key={board.id}
                            board={board}
                            index={i}
                            onOpen={remember}
                          />
                        ))}
                        {canCreate && !q && (
                          <button
                            type="button"
                            onClick={() =>
                              setModal({
                                type: "board",
                                projectId: p.id,
                                wsName: ws.name,
                              })
                            }
                            className="group grid min-h-32 place-items-center border border-dashed border-line bg-panel/30 p-4 text-sm text-dim transition-colors hover:border-neon hover:bg-neon/5 hover:text-neon focus-visible:outline-2 focus-visible:outline-neon"
                          >
                            <span className="inline-flex items-center gap-2 font-mono text-xs">
                              <PlusIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                              <span>Tạo bảng mới</span>
                            </span>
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
            <div className="border border-line bg-panel/50 p-6 text-center">
              <p className="text-sm text-dim">
                Không có bảng nào khớp với{" "}
                <span className="font-mono text-ink">"{query}"</span>.
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 font-mono text-xs text-neon hover:underline"
              >
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </div>

      <PromptModal
        open={modal?.type === "workspace"}
        title="Tạo không gian làm việc mới"
        description="Nhóm các dự án và bảng công việc của một team vào cùng một nơi."
        label="Tên workspace"
        placeholder="Ví dụ: Team Frontend"
        onClose={() => setModal(null)}
        onSubmit={async (name) => {
          await createWorkspace(name);
          await refreshHome();
        }}
      />

      <PromptModal
        open={modal?.type === "board"}
        title="Tạo bảng công việc mới"
        description={modal?.wsName ? `Thuộc workspace: ${modal.wsName}` : undefined}
        label="Tên bảng"
        placeholder="Ví dụ: Sprint Tuần 1"
        onClose={() => setModal(null)}
        onSubmit={async (name) => {
          await createBoard(name, modal.projectId, modal.visibility);
          await refreshHome();
        }}
      >
        <label className="mt-4 block text-sm text-dim">
          Quyền truy cập
          <select className="mt-2 w-full border border-line bg-void p-2 text-ink"
            value={modal?.visibility ?? "private"}
            onChange={(e) => setModal({ ...modal, visibility: e.target.value })}>
            <option value="private">Riêng tư · Bạn, Owner và người được mời</option>
            <option value="workspace">Toàn bộ Workspace</option>
          </select>
        </label>
      </PromptModal>
      <ConfirmModal
        open={Boolean(deleting)}
        title="Xóa workspace"
        message={`Xóa "${deleting?.name}" cùng toàn bộ bảng và thẻ bên trong? Không thể hoàn tác.`}
        confirmText="Xóa workspace"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            await deleteWorkspace(deleting.id);
            await refreshHome();
          } catch (e) {
            alert(e.message);
          }
        }}
      />
    </>
  );
}

export default Workspaces;
