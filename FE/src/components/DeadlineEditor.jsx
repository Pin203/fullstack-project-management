import { useEffect, useImperativeHandle, useRef, useState } from "react";
import Deadline from "./Deadline";

export default function DeadlineEditor({ ref, card, today, done, readOnly, onDeadline }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef(null);
  const pending = useRef(null);
  const start = draft?.start ?? card.startDate ?? "";
  const value = draft?.end ?? card.dueDate ?? "";

  useEffect(() => () => clearTimeout(timer.current), []);
  useImperativeHandle(ref, () => ({ flush }));

  // Đóng thẻ phải chờ đúng yêu cầu hiện tại, không gửi lần thứ hai.
  function flush(next = draft) {
    clearTimeout(timer.current);
    if (pending.current) return pending.current;
    if (!next || readOnly) return true;
    if (next.start && next.end && next.start > next.end) {
      setError("Ngày bắt đầu phải trước hoặc trùng hạn hoàn thành.");
      return false;
    }
    setSaving(true);
    setError("");
    pending.current = onDeadline({ startDate: next.start || null, dueDate: next.end || null })
      .then(() => {
        setSaved(true);
        setDraft(null);
        return true;
      })
      .catch((err) => {
        setError(err.message);
        return false;
      })
      .finally(() => {
        pending.current = null;
        setSaving(false);
      });
    return pending.current;
  }

  function change(from, end) {
    clearTimeout(timer.current);
    const next = { start: from, end };
    setDraft(next);
    setError("");
    setSaved(false);
    timer.current = setTimeout(() => flush(next), 550);
  }

  if (readOnly && !card.dueDate && !card.startDate) return null;
  return (
    <div>
      <label className="mb-3 block font-mono text-xs uppercase text-dim">
        Ngày bắt đầu
        {readOnly ? <span className="block">{start ? start.split("-").reverse().join("/") : "Chưa đặt"}</span> : (
          <input type="date" min="1000-01-01" max={value || "9999-12-31"} value={start}
            disabled={saving} onChange={(e) => change(e.target.value, value)}
            className="mt-1.5 block w-full min-w-0 border border-line bg-void p-2 text-ink [color-scheme:dark]" />
        )}
      </label>
      <label className="block font-mono text-xs uppercase text-dim">
        Hạn hoàn thành
        {!readOnly && (
          <input type="date" min={start || "1000-01-01"} max="9999-12-31" value={value}
            disabled={saving} onChange={(e) => change(start, e.target.value)}
            className="mt-1.5 block w-full min-w-0 border border-line bg-void p-2 text-ink [color-scheme:dark]" />
        )}
      </label>
      <Deadline date={card.dueDate} done={done} today={today} />
      {!readOnly && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span role="status" className="mr-auto text-emerald">
            {saving ? "Đang lưu…" : error ? "" : draft ? "Chờ lưu…" : saved ? "✓ Đã lưu" : "Tự động lưu"}
          </span>
          {value && <button type="button" disabled={saving} onClick={() => change(start, "")}
            className="border border-line px-3 py-2 text-dim">Gỡ hạn</button>}
          {error && <>
            <p role="alert" className="w-full text-magenta">{error}</p>
            <button type="button" className="border border-neon px-3 py-2 text-neon"
              onClick={() => flush()}>Thử lại</button>
            <button type="button" onClick={() => { setDraft(null); setError(""); }}>Hủy thay đổi</button>
          </>}
        </div>
      )}
    </div>
  );
}
