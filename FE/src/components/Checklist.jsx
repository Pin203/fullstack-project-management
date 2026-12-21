import { useEffect, useState } from "react";
import { checklist } from "../api";

export default function Checklist({ taskId, readOnly }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState(null);
  const api = checklist(taskId);
  const count = items.filter((item) => item.done).length;

  useEffect(() => {
    let alive = true;
    checklist(taskId).list().then((rows) => alive && setItems(rows))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setBusy(false));
    return () => { alive = false; };
  }, [taskId]);

  function reset() {
    setEditing(null);
    setTitle("");
  }

  async function run(action, clear = false) {
    setBusy(true);
    setError("");
    try {
      setItems(await action());
      if (clear) reset();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="my-5 space-y-3 text-sm">
      <h3 className="font-semibold">Công việc con · {count}/{items.length}</h3>
      {items.length > 0 && <progress className="w-full accent-cyan-400" value={count} max={items.length} />}
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-3">
          <label className="flex min-w-0 flex-1 items-center gap-2">
            <input type="checkbox" checked={!!item.done} disabled={readOnly || busy}
              onChange={() => run(() => api.edit(item.id, { done: !item.done }))} />
            <span className={`break-all ${item.done ? "text-dim line-through" : ""}`}>{item.title}</span>
          </label>
          {!readOnly && <>
            <button disabled={busy} className="text-neon" onClick={() => {
              setEditing(item.id);
              setTitle(item.title);
            }}>Sửa</button>
            <button disabled={busy} className="text-magenta" onClick={() => {
              if (window.confirm(`Xóa “${item.title}”?`)) run(() => api.remove(item.id), editing === item.id);
            }}>Xóa</button>
          </>}
        </div>
      ))}
      {!readOnly && <form className="flex gap-2" onSubmit={(e) => {
        e.preventDefault();
        if (!busy && title.trim()) run(() => editing ? api.edit(editing, { title }) : api.add(title), true);
      }}>
        <input className="min-w-0 flex-1 border border-line bg-void p-2" disabled={busy}
          placeholder="Thêm công việc con" aria-label="Công việc con" maxLength={255}
          value={title} onChange={(e) => setTitle(e.target.value)} />
        <button className="text-neon" disabled={busy || !title.trim()}>{editing ? "Lưu" : "Thêm"}</button>
        {editing && <button type="button" onClick={reset}>Hủy</button>}
      </form>}
      {error && <p role="alert" className="text-magenta">{error}</p>}
    </section>
  );
}
