import { useEffect, useRef, useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import { MoreIcon, PlusIcon } from "./Icons";
import TaskCard from "./TaskCard";

function ColumnActions({ list, onRename, onToggleDone, onDelete }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  function select(action) {
    setOpen(false);
    trigger.current.focus();
    action();
  }

  const item = "block w-full px-3 py-3 text-left hover:bg-panel focus-visible:text-neon";
  return (
    <div
      ref={root}
      className="relative shrink-0"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          trigger.current.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Tùy chọn cột ${list.title}`}
        aria-expanded={open}
        onClick={() => {
          if (!open) root.current.closest("section")?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
          setOpen(!open);
        }}
        className="grid size-10 place-items-center text-dim hover:bg-elevated hover:text-neon"
      >
        <MoreIcon className="size-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 w-56 border border-line bg-elevated py-1 text-sm text-ink shadow-glow">
          <button type="button" className={item} onClick={() => select(onRename)}>Đổi tên cột</button>
          <button type="button" className={item} onClick={() => select(onToggleDone)}>
            {list.is_done ? "Bỏ đánh dấu hoàn thành" : "Đánh dấu là cột hoàn thành"}
          </button>
          <button type="button" className={`${item} border-t border-line text-magenta`} onClick={() => select(onDelete)}>
            Xóa cột
          </button>
        </div>
      )}
    </div>
  );
}

function Column({ today, list, dragHandle, onRename, onToggleDone, onDelete, readOnly, onAddCard, onOpen, onMoveNext, onRemove }) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onAddCard(list.id, trimmed);
      setText("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className={`w-[85vw] max-w-xs shrink-0 snap-start border border-line border-t-2 ${list.meta.border} bg-panel/80 p-3 md:w-72`}
    >
      <div className="mb-2 flex items-center gap-2 pl-1">
        <div className="flex min-w-0 flex-1 items-center gap-2" {...dragHandle}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${list.meta.dot}`} />
          <h2 className="break-words min-w-0 text-sm font-semibold uppercase tracking-wide text-ink">
            {list.is_done ? "✓ " : ""}{list.title}
          </h2>
        </div>
        <span className="border border-line bg-void px-2 py-0.5 font-mono text-[11px] text-dim">
          {list.cards.length}
        </span>
        {!readOnly && (
          <ColumnActions list={list} onRename={onRename} onToggleDone={onToggleDone} onDelete={onDelete} />
        )}
      </div>
      <Droppable type="CARD" droppableId={list.id} isDropDisabled={readOnly}>
        {(provided, snapshot) => (
          <ul
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`min-h-6 space-y-2 rounded transition-colors ${
              snapshot.isDraggingOver ? "bg-neon/5 ring-1 ring-neon/30" : ""
            }`}
          >
            {list.cards.map((card, index) => (
              <TaskCard
                done={list.is_done}
                today={today}
                key={card.id}
                card={card}
                index={index}
                readOnly={readOnly}
                onOpen={onOpen}
                onMoveNext={onMoveNext}
                onRemove={onRemove}
              />
            ))}
            {provided.placeholder}
          </ul>
        )}
      </Droppable>

      {!readOnly &&
        (adding ? (
          <div className="mt-3 border border-line bg-void p-2">
            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
                if (e.key === "Escape") setAdding(false);
              }}
              placeholder="Nhập tiêu đề thẻ..."
              rows={2}
              className="w-full resize-none bg-transparent text-sm text-ink placeholder:text-dim/55 outline-none"
            />
            <div className="mt-2 flex items-center gap-3 font-mono text-xs">
              <button
                type="button"
                disabled={!text.trim() || submitting}
                onClick={submit}
                className="chamfer bg-neon px-3 py-1 font-bold text-void transition-colors hover:bg-white disabled:opacity-40"
              >
                {submitting ? "Đang thêm..." : "Thêm thẻ"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setText("");
                  setAdding(false);
                }}
                className="text-dim hover:text-ink"
              >
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-3 flex w-full items-center gap-1.5 border border-dashed border-line/70 px-2.5 py-2 text-left font-mono text-xs text-dim transition-colors hover:border-neon/60 hover:bg-neon/5 hover:text-neon"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>Thêm thẻ</span>
          </button>
        ))}
    </section>
  );
}

export default Column;
