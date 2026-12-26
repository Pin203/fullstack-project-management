import Deadline from "./Deadline";
import { useEffect, useState } from "react";
import { formatDateTime } from "../utils/format";
import Labels from "./Labels";
import CommentList from "./CommentList";
import Checklist from "./Checklist";
import { CloseIcon, TrashIcon } from "./Icons";

function DeadlineEditor({ card, today, done, readOnly, onDeadline }) {
  const [start, setStart] = useState(card.startDate ?? "");
  const [value, setValue] = useState(card.dueDate ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(date, from = start) {
    if (from && date && from > date) {
      setError("Ngày bắt đầu phải trước hoặc trùng hạn hoàn thành");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onDeadline({ startDate: from || null, dueDate: date || null });
      setStart(from);
      setValue(date ?? "");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (readOnly && !card.dueDate && !card.startDate) return null;
  return (
    <div>
      <label className="mb-3 block font-mono text-xs uppercase text-dim">
        Ngày bắt đầu
        {readOnly ? <span className="block">{start ? start.split("-").reverse().join("/") : "Chưa đặt"}</span> : (
          <input type="date" min="1000-01-01" max={value || "9999-12-31"} value={start}
            disabled={saving} onChange={(e) => setStart(e.target.value)}
            className="mt-1.5 block w-full min-w-0 border border-line bg-void p-2 text-ink [color-scheme:dark]" />
        )}
      </label>
      <label className="block font-mono text-xs uppercase text-dim">
        Hạn hoàn thành
        {!readOnly && (
          <input type="date" min={start || "1000-01-01"} max="9999-12-31" value={value}
            disabled={saving} onChange={(e) => setValue(e.target.value)}
            className="mt-1.5 block w-full min-w-0 border border-line bg-void p-2 text-ink [color-scheme:dark]" />
        )}
      </label>
      <Deadline date={card.dueDate} done={done} today={today} />
      {!readOnly && (
        <div className="mt-2 flex gap-4 text-xs">
          <button type="button" disabled={saving || (value === (card.dueDate ?? "") && start === (card.startDate ?? ""))}
            onClick={() => save(value)} className="text-neon disabled:opacity-50">
            {saving ? "Đang lưu…" : "Lưu ngày"}
          </button>
          {card.dueDate && (
            <button type="button" disabled={saving} onClick={() => save(null, card.startDate ?? "")} className="text-dim">
              Gỡ hạn
            </button>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-magenta">{error}</p>}
    </div>
  );
}

function TaskModal({
  today,
  done,
  onDeadline,
  card,
  columns,
  columnMeta,
  revision,
  members,
  readOnly,
  onClose,
  onEdit,
  onMove,
  onAssign,
  onRemove,
}) {
  const [title, setTitle] = useState(card.title);
  const [desc, setDesc] = useState(card.description ?? "");
  const [editingDesc, setEditingDesc] = useState(false);
  const [localRevision, setRefreshKey] = useState(0);
  const refreshKey = localRevision + revision;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const saveTitle = async () => {
    if (readOnly) return;
    const t = title.trim();
    if (!t) {
      setTitle(card.title);
      return;
    }
    if (t !== card.title) {
      await onEdit(card, { title: t });
      setRefreshKey((k) => k + 1);
    }
  };

  const saveDesc = async () => {
    if (readOnly) return;
    setEditingDesc(false);
    if (desc !== (card.description ?? "")) {
      await onEdit(card, { description: desc });
    }
  };

  const changeStatus = async (value) => {
    if (readOnly) return;
    await onMove(card, value);
    setRefreshKey((k) => k + 1);
  };

  const statusMeta = columnMeta?.[card.list_id];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 sm:p-6 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="my-4 w-full max-w-5xl border border-neon/35 bg-elevated text-ink shadow-glow">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-line bg-panel px-6 py-4">
          <div className="min-w-0 flex-1">
            {readOnly ? (
              <h2 className="text-2xl font-semibold text-ink">{card.title}</h2>
            ) : (
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
                className="w-full bg-transparent px-1 text-2xl font-semibold text-ink outline-none focus:ring-1 focus:ring-neon"
              />
            )}
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 border border-line bg-void px-2.5 py-0.5 font-mono text-xs text-ink">
                <span className={`h-2 w-2 rounded-full ${statusMeta?.dot ?? "bg-neon"}`} />
                {statusMeta?.label ?? card.list_id}
              </span>
              {readOnly && (
                <span className="border border-amber/40 bg-amber/10 px-2 py-0.5 font-mono text-[11px] text-amber">
                  Chỉ xem
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-dim transition-colors hover:text-neon"
            title="Đóng (Esc)"
            aria-label="Đóng"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-[1fr_280px]">
          {/* Trái: mô tả + bình luận */}
          <div className="p-6">
            <div className="border border-line bg-panel/60">
              <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2.5 text-sm">
                <span>
                  <strong className="text-ink">Mô tả</strong>
                  {card.created_at && (
                    <span className="ml-2 font-mono text-xs text-dim">
                      tạo lúc {formatDateTime(card.created_at)}
                    </span>
                  )}
                </span>
                {!readOnly && !editingDesc && (
                  <button
                    type="button"
                    onClick={() => setEditingDesc(true)}
                    className="font-mono text-xs text-neon hover:underline"
                  >
                    Sửa
                  </button>
                )}
              </div>
              <div className="p-4 text-sm">
                {editingDesc && !readOnly ? (
                  <>
                    <textarea
                      autoFocus
                      value={desc}
                      onChange={(e) => setDesc(e.target.value)}
                      rows={5}
                      placeholder="Thêm mô tả chi tiết hơn..."
                      className="w-full resize-none border border-line bg-void p-3 text-ink placeholder:text-dim/55 outline-none focus:border-neon"
                    />
                    <div className="mt-3 flex items-center gap-3 font-mono text-xs">
                      <button
                        type="button"
                        onClick={saveDesc}
                        className="chamfer bg-neon px-3.5 py-1.5 font-bold text-void hover:bg-white"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDesc(card.description ?? "");
                          setEditingDesc(false);
                        }}
                        className="text-dim hover:text-ink"
                      >
                        Hủy
                      </button>
                    </div>
                  </>
                ) : card.description ? (
                  <p className="whitespace-pre-wrap leading-relaxed text-ink">
                    {card.description}
                  </p>
                ) : (
                  <p className="italic text-dim">Chưa có mô tả.</p>
                )}
              </div>
            </div>

            <Checklist taskId={card.id} readOnly={readOnly} />
            <CommentList taskId={card.id} readOnly={readOnly} refreshKey={refreshKey} />
          </div>

          {/* Phải: sidebar */}
          <aside className="space-y-5 border-t border-line bg-panel/40 p-6 text-sm md:border-l md:border-t-0">
            <DeadlineEditor card={card} today={today} done={done} readOnly={readOnly} onDeadline={onDeadline} />
            <div>
              <label
                htmlFor="modal-status"
                className="mb-1.5 block font-mono text-xs uppercase text-dim"
              >
                Trạng thái
              </label>
              <select
                id="modal-status"
                disabled={readOnly}
                value={card.list_id}
                onChange={(e) => changeStatus(e.target.value)}
                className="w-full border border-line bg-void px-2.5 py-2 font-mono text-xs text-ink outline-none focus:border-neon disabled:opacity-60"
              >
                {columns.map((c) => (
                  <option key={c} value={c}>
                    {columnMeta?.[c]?.label ?? c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <h3 className="font-mono text-xs uppercase text-dim">Nhãn</h3>
              <Labels selected={card.labels} onChange={readOnly ? null : (labels) => onEdit(card, { labels })} />
            </div>
            <div>
              <label
                htmlFor="modal-assignee"
                className="mb-1.5 block font-mono text-xs uppercase text-dim"
              >
                Người được giao
              </label>
              <select
                id="modal-assignee"
                disabled={readOnly}
                value={card.assignee_id ?? ""}
                onChange={(e) => onAssign(card, e.target.value)}
                className="w-full border border-line bg-void px-2.5 py-2 font-mono text-xs text-ink outline-none focus:border-neon disabled:opacity-60"
              >
                <option value="">Chưa giao</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-1 font-mono text-xs uppercase text-dim">Ngày tạo</p>
              <p className="font-mono text-xs text-ink">
                {formatDateTime(card.created_at)}
              </p>
            </div>

            {!readOnly && (
              <div className="border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => onRemove(card)}
                  className="inline-flex items-center gap-2 font-mono text-xs text-dim transition-colors hover:text-magenta"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  <span>Xóa thẻ này</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

export default TaskModal;
