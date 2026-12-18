// Bỏ dấu tiếng Việt và đổi thành chữ thường, để gõ "lich" cũng ra "Lịch".
export function normalize(text) {
  return text
    .normalize("NFD") // tách dấu ra khỏi chữ cái (ị thành i + dấu chấm)
    .replace(/[\u0300-\u036f]/g, "") // xóa các dấu vừa tách
    .toLowerCase()
    .replace(/đ/g, "d"); // chữ đ không tách được nên đổi riêng
}

// Lọc cây workspace > project > bảng theo tên bảng.
// Khi đang tìm kiếm (query khác rỗng): bỏ project không còn bảng nào,
// bỏ workspace không còn project nào. Không tìm thì giữ nguyên tất cả.
export function filterWorkspaces(workspaces, query) {
  const q = normalize(query.trim());
  if (!q) return workspaces; // không tìm gì thì giữ nguyên

  return workspaces.flatMap((ws) => {
    // Tên workspace khớp: hiện cả workspace với mọi bảng
    if (normalize(ws.name).includes(q)) return [ws];

    // Không khớp: chỉ giữ các bảng có tên khớp
    const projects = ws.projects
      .map((p) => ({
        ...p,
        boards: p.boards.filter((b) => normalize(b.name).includes(q)),
      }))
      .filter((p) => p.boards.length > 0);

    return projects.length > 0 ? [{ ...ws, projects }] : [];
  });
}
