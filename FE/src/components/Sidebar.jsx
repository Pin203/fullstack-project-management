import { NavLink } from "react-router-dom";
import { BoardIcon, PlusIcon, UsersIcon } from "./Icons";

const navItem = "flex items-center gap-3 px-3 py-2 text-sm transition-colors";

function Sidebar({ workspaces, onCreateWorkspace }) {
  return (
    <aside className="hidden space-y-6 md:sticky md:top-20 md:flex md:flex-col md:self-start">
      <nav className="space-y-1 border border-line bg-panel/70 p-2">
        <NavLink
          to="/workspaces"
          end
          className={({ isActive }) =>
            `${navItem} ${
              isActive
                ? "border-l-2 border-neon bg-neon/10 font-semibold text-neon"
                : "text-dim hover:bg-elevated hover:text-ink"
            }`
          }
        >
          <BoardIcon className="h-4 w-4 shrink-0" />
          <span>Tất cả bảng</span>
        </NavLink>
      </nav>

      <div className="border border-line bg-panel/70 p-3">
        <div className="flex items-center justify-between px-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-dim">
            Không gian ({workspaces.length})
          </p>
          <button
            type="button"
            onClick={onCreateWorkspace}
            className="inline-flex items-center gap-1 font-mono text-xs text-neon transition-colors hover:text-white"
            title="Tạo workspace mới"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Thêm</span>
          </button>
        </div>

        <nav className="mt-3 space-y-1">
          {workspaces.map((ws) => {
            const boardCount = (ws.projects ?? []).reduce(
              (sum, p) => sum + (p.boards?.length ?? 0),
              0
            );
            return (
              <div key={ws.id} className="group flex items-center justify-between gap-1">
                <a
                  href={`#ws-${ws.id}`}
                  className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2 text-sm text-ink transition-colors hover:bg-elevated hover:text-neon focus-visible:outline-2 focus-visible:outline-neon"
                >
                  <span className="chamfer flex h-6 w-6 shrink-0 items-center justify-center bg-neon/15 font-mono text-xs font-semibold text-neon">
                    {ws.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="truncate">{ws.name}</span>
                  <span className="ml-auto font-mono text-[11px] text-dim">
                    {boardCount}
                  </span>
                </a>
                <NavLink
                  to={`/workspaces/${ws.id}/members`}
                  title={`Thành viên của ${ws.name}`}
                  className="p-1.5 text-dim opacity-70 transition-colors hover:text-neon group-hover:opacity-100"
                >
                  <UsersIcon className="h-3.5 w-3.5" />
                </NavLink>
              </div>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

export default Sidebar;
