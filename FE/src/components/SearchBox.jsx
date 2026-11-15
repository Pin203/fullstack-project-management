import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHome } from "../api";
import { normalize } from "../utils/search";

const covers = ["bg-neon/15", "bg-magenta/15", "bg-ink/10", "bg-dim/20"];

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem("recentBoards")) || [];
  } catch {
    return [];
  }
}

function SearchBox() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [boards, setBoards] = useState(null); // null = đang tải
  const [active, setActive] = useState(0); // dòng đang chọn bằng phím mũi tên
  const [recent, setRecent] = useState(getRecent);
  const boxRef = useRef(null);
  const navigate = useNavigate();

  // Mỗi lần mở menu thì tải lại, để bảng mới tạo cũng tìm thấy
  useEffect(() => {
    if (!open) return;
    getHome()
      .then((workspaces) =>
        setBoards(
          workspaces.flatMap((w) =>
            w.projects.flatMap((p) =>
              p.boards.map((b) => ({ ...b, where: `${w.name} / ${p.name}` }))
            )
          )
        )
      )
      .catch(() => setBoards([]));
  }, [open]);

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
    // Ghi nhớ bảng vừa mở (cùng khóa với mục "Đã xem gần đây" ở trang Workspaces)
    const item = { id: board.id, name: board.name, done: board.done, total: board.total };
    const next = [item, ...recent.filter((b) => b.id !== board.id)].slice(0, 3);
    setRecent(next);
    try {
      localStorage.setItem("recentBoards", JSON.stringify(next));
    } catch {
      // Bỏ qua nếu trình duyệt chặn
    }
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
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      pick(results[active]);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor="search" className="sr-only">
        Tìm bảng
      </label>
      <input
        id="search"
        type="search"
        autoComplete="off"
        placeholder="Tìm bảng..."
        value={text}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        className="w-full border border-line bg-void px-3 py-2 text-sm text-ink placeholder:text-dim/60 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
      />

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-full min-w-72 border border-line bg-panel shadow-lg">
          <p className="border-b border-line px-3 py-2 font-mono text-xs uppercase text-dim">
            {q ? "Bảng" : "Các bảng gần đây"}
          </p>

          {q && boards === null && (
            <p className="px-3 py-3 text-sm text-dim">Đang tải...</p>
          )}
          {q && boards !== null && results.length === 0 && (
            <p className="px-3 py-3 text-sm text-dim">Không có bảng nào khớp.</p>
          )}
          {!q && results.length === 0 && (
            <p className="px-3 py-3 text-sm text-dim">Chưa xem bảng nào.</p>
          )}

          <ul>
            {results.map((b, i) => (
              <li key={b.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(b)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left ${
                    i === active ? "bg-neon/10" : ""
                  }`}
                >
                  <span className={`h-8 w-8 shrink-0 ${covers[i % covers.length]}`} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-ink">{b.name}</span>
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