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
      <button aria-label={`Thông báo giao việc (${items.length})`} className="relative p-1 text-ink"
        onClick={() => { dialog.current.showModal(); refresh(); }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 20q2 3 4 0" />
        </svg>
        {items.length > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-neon px-1 text-xs text-black">{items.length}</span>}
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
