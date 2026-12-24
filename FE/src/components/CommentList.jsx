import Avatar from "./Avatar";
import { useEffect, useMemo, useState } from "react";
import { createComment, deleteComment, getActivities, getComments } from "../api";
import { formatDateTime } from "../utils/format";

const activityText = (a) =>
  a.type === "moved"
    ? `đã chuyển thẻ này từ ${a.from_value} sang ${a.to_value}`
    : `đã đổi tên thẻ từ "${a.from_value}" thành "${a.to_value}"`;

function CommentList({ taskId, readOnly = false, refreshKey = 0 }) {
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.allSettled([getComments(taskId), getActivities(taskId)])
      .then(([commentsResult, activitiesResult]) => {
        if (!alive) return;
        const errors = [];
        if (commentsResult.status === "rejected") errors.push("Không thể tải bình luận");
        if (activitiesResult.status === "rejected") errors.push("Không thể tải lịch sử");

        setComments(commentsResult.value ?? []);
        setActivities(activitiesResult.value ?? []);
        setLoadError(errors.join(". "));
      });
    return () => {
      alive = false;
    };
  }, [taskId, refreshKey]);

  const send = async () => {
    const trimmed = text.trim();
    if (readOnly || !trimmed || sending) return;
    setErr("");
    setSending(true);
    try {
      await createComment(taskId, trimmed);
      setText("");
      const latestComments = await getComments(taskId);
      setComments(latestComments);
    } catch (e) {
      setErr(e.message);
    } finally {
      setSending(false);
    }
  };

  const remove = async (c) => {
    if (readOnly) return;
    setErr("");
    try {
      await deleteComment(c.id);
      setComments((prev) => prev.filter((x) => x.id !== c.id));
    } catch (e) {
      setErr(e.message);
    }
  };

  const timeline = useMemo(
    () =>
      [
        ...comments.map((c) => ({ ...c, kind: "comment" })),
        ...activities.map((a) => ({ ...a, kind: "activity" })),
      ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    [comments, activities]
  );

  return (
    <>
      {timeline.length > 0 && (
        <ul className="mt-6 space-y-4 border-l border-line pl-5">
          {timeline.map((item) =>
            item.kind === "activity" ? (
              <li key={`a-${item.id}`} className="relative text-sm text-dim">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-dim" />
                <strong className="text-ink">{item.user_name ?? "Ẩn danh"}</strong>{" "}
                {activityText(item)}
                <span className="ml-2 font-mono text-xs">
                  {formatDateTime(item.created_at)}
                </span>
              </li>
            ) : (
              <li
                key={`c-${item.id}`}
                className="relative border border-line bg-panel/70"
              >
                <span className="absolute -left-[25px] top-3 h-2 w-2 rounded-full bg-neon shadow-glow-sm" />
                <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2 text-sm">
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <Avatar name={item.user_name} userId={item.has_avatar ? item.user_id : null} />
                    <strong className="text-ink">{item.user_name ?? "Ẩn danh"}</strong>
                    <span className="ml-2 font-mono text-xs text-dim">
                      {formatDateTime(item.created_at)}
                    </span>
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      className="font-mono text-xs text-dim transition-colors hover:text-magenta"
                    >
                      Xóa
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-wrap px-4 py-3 text-sm leading-relaxed text-ink">
                  {item.content}
                </p>
              </li>
            )
          )}
        </ul>
      )}

      {loadError && <p className="mt-2 font-mono text-xs text-magenta">{loadError}</p>}
      {!readOnly && (
        <div className="mt-8">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wider text-ink">
            Thêm bình luận
          </h3>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                send();
              }
            }}
            rows={4}
            placeholder="Viết bình luận... (Ctrl+Enter để gửi)"
            className="w-full resize-none border border-line bg-void p-3 text-sm text-ink placeholder:text-dim/55 outline-none focus:border-neon"
          />
          {err && <p className="mt-2 font-mono text-xs text-magenta">{err}</p>}
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={send}
              disabled={!text.trim() || sending}
              className="chamfer bg-neon px-4 py-1.5 font-mono text-xs font-bold text-void transition-colors hover:bg-white disabled:opacity-40"
            >
              {sending ? "Đang gửi..." : "Bình luận"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default CommentList;
