import { useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import { PlusIcon } from "./Icons";
import TaskCard from "./TaskCard";

function Column({ list, dragHandle, onRename, onToggleDone, onDelete, readOnly, onAddCard, onOpen, onMoveNext, onRemove }) {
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
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex min-w-0 items-center gap-2" {...dragHandle}>
          <span className={`h-2 w-2 rounded-full ${list.meta.dot}`} />
          <h2 className="break-words min-w-0 text-sm font-semibold uppercase tracking-wide text-ink">
            {list.is_done ? "✓ " : ""}{list.title}
          </h2>
        </div>
        <span className="border border-line bg-void px-2 py-0.5 font-mono text-[11px] text-dim">
          {list.cards.length}
        </span>
      </div>

      {!readOnly && (
        <div className="mb-3 flex items-center gap-3 text-xs text-dim">
          <button className="hover:text-neon" onClick={onRename}>Đổi tên</button>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={Boolean(list.is_done)} onChange={onToggleDone} />
            Hoàn thành
          </label>
          <button className="ml-auto hover:text-magenta" onClick={onDelete}>Xóa cột</button>
        </div>
      )}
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
