const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export function vietnamToday(now = new Date()) {
  return calendar.format(now);
}

export function deadlineStatus(dueDate, done, today) {
  if (!dueDate) return null;
  const days = (Date.parse(dueDate) - Date.parse(today)) / 86400000;
  if (done) return { text: "Đã hoàn thành", color: "text-emerald" };
  if (days < 0) return { text: `Quá hạn ${-days} ngày`, color: "text-magenta" };
  if (days === 0) return { text: "Đến hạn hôm nay", color: "text-amber" };
  if (days === 1) return { text: "Đến hạn ngày mai", color: "text-amber" };
  return { text: `Còn ${days} ngày`, color: "text-emerald" };
}
