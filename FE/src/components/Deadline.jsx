import { deadlineStatus } from "../utils/deadline";

export default function Deadline({ date, done, today }) {
  const status = deadlineStatus(date, done, today);
  if (!status) return null;
  return (
    <time dateTime={date} className={`mt-2 block text-xs ${status.color}`}>
      {status.text} · {date.split("-").reverse().join("/")}
    </time>
  );
}
