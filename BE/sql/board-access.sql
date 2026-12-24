-- Chạy một lần sau owner-2.sql, khi backend đã dừng và đã sao lưu.
-- Bảng cũ giữ quyền Workspace. Các bảng tạo sau mặc định riêng tư.
ALTER TABLE boards ADD COLUMN visibility ENUM('workspace','private') NOT NULL DEFAULT 'workspace';
ALTER TABLE boards ALTER COLUMN visibility SET DEFAULT 'private';

-- Một lần tham gia workspace chỉ có một quyền riêng trên mỗi bảng.
CREATE TABLE board_members (
  board_id VARCHAR(36) NOT NULL,
  membership_id VARCHAR(36) NOT NULL,
  role ENUM('viewer','member','admin') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (board_id, membership_id),
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
  FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Dùng chung cho trang chủ, tìm kiếm, API trực tiếp và giao việc.
CREATE SQL SECURITY INVOKER VIEW board_access AS
SELECT b.id AS board_id, w.id AS workspace_id, m.user_id,
       m.id AS membership_id, w.owner_id = m.user_id AS is_owner,
       CASE WHEN w.owner_id = m.user_id THEN 'admin'
            WHEN m.role = 'viewer' THEN 'viewer'
            ELSE COALESCE(bm.role, m.role) END AS role
FROM boards b
JOIN projects p ON p.id = b.project_id
JOIN workspaces w ON w.id = p.workspace_id
JOIN memberships m ON m.workspace_id = w.id
LEFT JOIN board_members bm ON bm.board_id = b.id AND bm.membership_id = m.id
WHERE b.visibility = 'workspace' OR w.owner_id = m.user_id OR bm.membership_id IS NOT NULL;
