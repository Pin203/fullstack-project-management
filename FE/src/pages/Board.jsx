import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { DragDropContext } from "@hello-pangea/dnd";
import {
  getBoard,
  getTasks,
  createTask,
  reorderTasks,
  deleteTask,
  updateTask,
  getMembers,
} from "../api";
import Column from "../components/Column";
import TaskModal from "../components/TaskModal";

const COLUMNS = ["todo", "doing", "test", "done"];
const NEXT = { todo: "doing", doing: "test", test: "done" };

// Gom task từ BE thành các cột theo status
function groupTasks(tasks) {
  return COLUMNS.map((status) => ({
    id: status,
    title: status,
    cards: tasks
      .filter((t) => t.status === status)
      .sort((a, b) => a.position - b.position),
  }));
}

function Board() {
  const { id } = useParams(); // lấy id bảng từ địa chỉ /boards/:id
  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState(groupTasks([]));
  const [members, setMembers] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState("");

  // Lưu id thẻ đang mở, không lưu cả thẻ, để modal luôn có dữ liệu mới nhất
  const openCard = lists.flatMap((l) => l.cards).find((c) => c.id === openId) ?? null;
  const canEdit = board?.role === "admin" || board?.role === "member";
  useEffect(() => {
    Promise.all([getBoard(id), getTasks(id), getMembers(id)])
      .then(([b, tasks, m]) => {
        setBoard(b);
        setLists(groupTasks(tasks));
        setMembers(m);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  // Gửi thứ tự các cột bị ảnh hưởng lên BE, lỗi thì hoàn tác
  const saveOrder = async (nextLists, affectedIds, snapshot) => {
    const items = nextLists
      .filter((l) => affectedIds.includes(l.id))
      .flatMap((l) => l.cards.map((c, i) => ({ id: c.id, status: l.id, position: i })));
    if (items.length === 0) return;
    try {
      await reorderTasks(items);
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  const addCard = async (listId, title) => {
    if (!title.trim()) return;
    const snapshot = lists;
    const list = lists.find((l) => l.id === listId);
    const card = {
      id: crypto.randomUUID(),
      title: title.trim(),
      status: listId,
      position: list.cards.length,
    };
    setLists((prev) =>
      prev.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, card] } : l))
    );
    try {
      await createTask({
        id: card.id,
        title: card.title,
        boardId: id,
        status: card.status,
        position: card.position,
      });
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  const onDragEnd = async ({ source, destination }) => {
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const snapshot = lists;
    const next = lists.map((l) => ({ ...l, cards: [...l.cards] }));
    const from = next.find((l) => l.id === source.droppableId);
    const to = next.find((l) => l.id === destination.droppableId);
    const [moved] = from.cards.splice(source.index, 1);
    to.cards.splice(destination.index, 0, { ...moved, status: to.id });
    setLists(next);

    await saveOrder(next, [from.id, to.id], snapshot);
  };

  // Chuyển thẻ sang cột bất kỳ (nút →, dropdown trong modal)
  const moveTo = async (card, toId) => {
    if (card.status === toId) return;
    const snapshot = lists;
    const next = lists.map((l) => ({ ...l, cards: [...l.cards] }));
    const from = next.find((l) => l.id === card.status);
    const to = next.find((l) => l.id === toId);
    from.cards = from.cards.filter((c) => c.id !== card.id);
    to.cards.push({ ...card, status: toId });
    setLists(next);

    await saveOrder(next, [from.id, to.id], snapshot);
  };

  const moveNext = (card) => {
    const toId = NEXT[card.status];
    if (toId) moveTo(card, toId);
  };

  // Trả về true nếu đã xóa, false nếu hủy hoặc lỗi
  const removeCard = async (card) => {
    if (!window.confirm(`Xóa thẻ "${card.title}"?`)) return false;
    const snapshot = lists;
    const next = lists.map((l) =>
      l.id === card.status
        ? { ...l, cards: l.cards.filter((c) => c.id !== card.id) }
        : l
    );
    setLists(next);
    try {
      await deleteTask(card.id);
      await saveOrder(next, [card.status], snapshot); // đánh lại position
      return true;
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
      return false;
    }
  };

  // Sửa tiêu đề / mô tả
  const editCard = async (card, fields) => {
    const snapshot = lists;
    setLists((prev) =>
      prev.map((l) => ({
        ...l,
        cards: l.cards.map((c) => (c.id === card.id ? { ...c, ...fields } : c)),
      }))
    );
    try {
      await updateTask(card.id, fields);
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  const assignCard = async (card, userId) => {
    const member = members.find((m) => m.id === userId);
    const patch = { assignee_id: userId || null, assignee_name: member?.name ?? null };
    const snapshot = lists;
    setLists((prev) =>
      prev.map((l) => ({
        ...l,
        cards: l.cards.map((c) => (c.id === card.id ? { ...c, ...patch } : c)),
      }))
    );
    try {
      await updateTask(card.id, { assigneeId: userId || null });
    } catch (e) {
      setLists(snapshot);
      setError(e.message);
    }
  };

  return (
    <div>
      <Link to="/workspaces" className="font-mono text-xs text-neon hover:underline">
        ← Quay lại
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">
        {board?.name ?? "Trang bảng"}
        {board && !canEdit && (
          <span className="ml-3 border border-line px-2 py-0.5 align-middle font-mono text-xs text-dim">
            Chỉ xem
          </span>
        )}
      </h1>

      {/* <p className="mt-2 font-mono text-sm text-dim">ID bảng: {id}</p> */}
      {error && <p className="mt-2 font-mono text-sm text-red-400">{error}</p>}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="mt-6 flex items-start gap-4 overflow-x-auto pb-48 snap-x snap-mandatory">
          {lists.map((list) => (
            <Column
              key={list.id}
              list={list}
              readOnly={canEdit}
              onAddCard={addCard}
              onOpen={(card) => setOpenId(card.id)}
              onMoveNext={moveNext}
              onRemove={removeCard}
            />
          ))}
        </div>
      </DragDropContext>

      {openCard && (
        <TaskModal
          key={openCard.id}
          card={openCard}
          columns={COLUMNS}
          members={members}
          readOnly={canEdit}
          onClose={() => setOpenId(null)}
          onEdit={editCard}
          onMove={moveTo}
          onAssign={assignCard}
          onRemove={async (card) => {
            if (await removeCard(card)) setOpenId(null);
          }}
        />
      )}
    </div>
  );
}

export default Board;