import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getInbox, readNotice } from "../api";

export default function Inbox() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const version = useRef(0);
  const navigate = useNavigate();

  async function refresh() {
    const request = ++version.current;
    try {
      const rows = await getInbox();
      if (request === version.current) {
        setItems(rows);
        setError("");
      }
    } catch (e) {
      if (request === version.current) setError(e.message);
    }
  }

  useEffect(() => {
    const initial = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  async function open(item) {
    try {
      await readNotice(item.notice);
      version.current++;
      setItems((all) => all.filter((row) => row.notice !== item.notice));
      dialog.current.close();
      navigate(`/boards/${encodeURIComponent(item.board_id)}`, { state: { taskId: item.id } });
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <button type="button" title="Thông báo giao việc" aria-haspopup="dialog"
        aria-label={`Thông báo giao việc (${items.length})`}
        className={`relative grid size-10 shrink-0 place-items-center rounded-full border transition-colors hover:border-neon/60 hover:bg-neon/10 hover:text-neon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon ${items.length ? "border-neon/40 bg-neon/5 text-neon" : "border-line bg-panel/70 text-ink"}`}
        onClick={() => { dialog.current.showModal(); refresh(); }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 9a6 6 0 0 0-12 0c0 4-1 6-2 7a1 1 0 0 0 1 1.6h14a1 1 0 0 0 1-1.6c-1-1-2-3-2-7ZM10 21a4 4 0 0 0 4 0" />
        </svg>
        {items.length > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-neon px-1 text-[10px] font-bold leading-none text-void ring-2 ring-void">{items.length > 99 ? "99+" : items.length}</span>}
      </button>
      <dialog ref={dialog} aria-label="Việc mới được giao"
        className="m-auto max-h-[75dvh] w-[min(26rem,92vw)] border border-line bg-panel p-5 text-ink backdrop:bg-black/70">
        <div className="mb-4 flex justify-between">
          <h2>Việc mới được giao</h2>
          <button onClick={() => dialog.current.close()}>Đóng</button>
        </div>
        {error ? <p role="alert">{error}</p> : items.length === 0 && <p>Chưa có việc mới</p>}
        {items.map((item) => (
          <button key={item.notice} onClick={() => open(item)}
            className="block w-full break-words border-t border-line py-3 text-left hover:text-neon">
            <span className="block text-xs text-dim">{item.board}</span>{item.title}
          </button>
        ))}
      </dialog>
    </>
  );
}
