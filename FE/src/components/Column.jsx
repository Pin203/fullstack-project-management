import { useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import TaskCard from "./TaskCard";

function Column({ list, onAddCard, onOpen, onMoveNext, onRemove }) {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");

  const submit = () => {
    onAddCard(list.id, text);
    setText("");
    // giữ ô nhập mở để thêm thẻ liên tiếp như Trello
  };

  return (
    <section className="w-[85vw] max-w-xs shrink-0 snap-start rounded-lg border border-dim/40 p-3 md:w-72">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="font-semibold">{list.title}</h2>
        <span className="font-mono text-xs text-dim">{list.cards.length}</span>
      </div>

      <Droppable droppableId={list.id}>
        {(provided, snapshot) => (
          <ul
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`min-h-2 space-y-2 rounded transition-colors ${
              snapshot.isDraggingOver ? "bg-neon/5" : ""
            }`}
          >
            {list.cards.map((card, index) => (
              <TaskCard
                key={card.id}
                card={card}
                index={index}
                onOpen={onOpen}
                onMoveNext={onMoveNext}
                onRemove={onRemove}
              />
            ))}
            {provided.placeholder}
          </ul>
        )}
      </Droppable>

      {adding ? (
        <div className="mt-2">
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
            className="w-full resize-none rounded border border-dim/40 bg-transparent p-2 text-sm outline-none"
          />
          <div className="mt-2 flex items-center gap-3 font-mono text-xs">
            <button onClick={submit} className="text-neon hover:underline">
              Thêm thẻ
            </button>
            <button onClick={() => setAdding(false)} className="text-dim hover:underline">
              Hủy
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="mt-2 w-full rounded px-2 py-1.5 text-left font-mono text-sm text-dim hover:text-neon"
        >
          + Thêm thẻ
        </button>
      )}
    </section>
  );
}

export default Column;