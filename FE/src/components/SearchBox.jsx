import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHome } from "../api";
import { BOARD_COVERS, getRecentBoards, saveRecentBoard } from "../utils/recent";
import { normalize } from "../utils/search";
import { SearchIcon } from "./Icons";

const CACHE_TTL_MS = 30_000;

function SearchBox() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [boards, setBoards] = useState(null); // null = chưa tải xong
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState(getRecentBoards);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const lastFetchedRef = useRef(0);
  const navigate = useNavigate();

  // Tải danh sách bảng khi mở dropdown (có cache 30s để tránh spam API khi bấm qua lại)
  useEffect(() => {
    if (!open) return;
    const now = Date.now();
    if (boards !== null && now - lastFetchedRef.current < CACHE_TTL_MS) return;

    let alive = true;
    getHome()
      .then((workspaces) => {
        if (!alive) return;
        lastFetchedRef.current = Date.now();
        setBoards(
          workspaces.flatMap((w) =>
            (w.projects ?? []).flatMap((p) =>
              (p.boards ?? []).map((b) => ({ ...b, where: `${w.name} / ${p.name}` }))
            )
          )
        );
      })
      .catch(() => alive && setBoards((prev) => prev ?? []));

    return () => {
      alive = false;
    };
  }, [open, boards]);

  function openDropdown() {
    setRecent(getRecentBoards());
    setOpen(true);
  }

  // Phím tắt "/" để nhảy nhanh vào ô tìm kiếm
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Bấm ra ngoài thì đóng
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const q = normalize(text.trim());
  const results = q
    ? (boards ?? []).filter((b) => normalize(b.name).includes(q)).slice(0, 8)
    : recent;

  function pick(board) {
    setRecent(saveRecentBoard(board));
    setOpen(false);
    setText("");
    navigate(`/boards/${board.id}`);
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      setOpen(false);
      e.currentTarget.blur();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      pick(results[active]);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor="search" className="sr-only">
        Tìm bảng
      </label>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
        <input
          ref={inputRef}
          id="search"
          type="search"
          autoComplete="off"
          placeholder="Tìm bảng nhanh... (nhấn /)"
          value={text}
          onFocus={openDropdown}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            openDropdown();
          }}
          onKeyDown={handleKeyDown}
          className="w-full border border-line bg-void py-1.5 pl-9 pr-3 text-sm text-ink placeholder:text-dim/55 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
        />
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-72 border border-line bg-elevated shadow-glow">
          <div className="flex items-center justify-between border-b border-line px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-dim">
            <span>{q ? "Kết quả tìm bảng" : "Các bảng gần đây"}</span>
            <span className="text-dim/70">ESC để đóng</span>
          </div>

          {q && boards === null && (
            <p className="px-3 py-3 text-sm text-dim">Đang tải danh sách bảng...</p>
          )}
          {q && boards !== null && results.length === 0 && (
            <p className="px-3 py-3 text-sm text-dim">Không có bảng nào khớp.</p>
          )}
          {!q && results.length === 0 && (
            <p className="px-3 py-3 text-sm text-dim">Chưa xem bảng nào gần đây.</p>
          )}

          <ul>
            {results.map((b, i) => (
              <li key={b.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(b)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                    i === active ? "bg-neon/10 text-neon" : "text-ink"
                  }`}
                >
                  <span
                    className={`h-8 w-8 shrink-0 border border-line ${
                      BOARD_COVERS[i % BOARD_COVERS.length]
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{b.name}</span>
                    {b.where && (
                      <span className="block truncate font-mono text-xs text-dim">
                        {b.where}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default SearchBox;
