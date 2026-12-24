import { normalize } from "./search.js";

export function matchesTask(task, filter, done, today) {
  const { query, person, label, due } = filter;
  if (query && !normalize([task.title, task.description].join(" ")).includes(normalize(query.trim()))) return false;
  if (person === "unassigned" ? task.assignee_id : person && task.assignee_id !== person) return false;
  if (label && !task.labels?.includes(label)) return false;
  if (due === "none") return !task.dueDate;
  if (due === "done") return !!done;
  if (!due) return true;
  if (done || !task.dueDate) return false;
  if (due === "today") return task.dueDate === today;
  return due === "late" ? task.dueDate < today : task.dueDate > today;
}
