-- Sao lưu và dừng ghi trước khi chạy. Dành cho treollo.sql (users.id VARCHAR(36)).
ALTER TABLE workspaces ADD COLUMN owner_id VARCHAR(36)
  CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL,
  ADD CONSTRAINT fk_workspace_owner FOREIGN KEY (owner_id) REFERENCES users(id);

-- Chọn một admin cho từng workspace, kể cả khi chỉ có một ứng viên.
SELECT w.id AS workspace_id, w.name, m.user_id, u.email
FROM workspaces w
LEFT JOIN memberships m ON m.workspace_id = w.id AND m.role = 'admin'
LEFT JOIN users u ON u.id = m.user_id
ORDER BY w.id, u.email;

-- Thay hai ID rồi chạy riêng cho từng workspace. Không tự đoán người tạo.
-- UPDATE workspaces w JOIN memberships m ON m.workspace_id = w.id
-- SET w.owner_id = m.user_id
-- WHERE w.id = 'WORKSPACE_ID' AND m.user_id = 'USER_ID' AND m.role = 'admin';
