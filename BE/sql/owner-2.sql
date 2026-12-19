-- Chỉ chạy sau khi đã chọn chủ sở hữu. Dừng nếu có bản ghi thiếu hoặc sai quyền.
DELIMITER //
CREATE PROCEDURE finalize_workspace_owner()
BEGIN
  IF EXISTS (SELECT 1 FROM workspaces w LEFT JOIN memberships m
    ON m.workspace_id = w.id AND m.user_id = w.owner_id AND m.role = 'admin'
    WHERE m.id IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Workspace thieu Owner co quyen admin';
  END IF;
  ALTER TABLE workspaces MODIFY owner_id VARCHAR(36)
    CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL;
END//
DELIMITER ;
CALL finalize_workspace_owner();
DROP PROCEDURE finalize_workspace_owner;
