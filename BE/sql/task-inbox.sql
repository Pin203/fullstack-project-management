ALTER TABLE tasks
  ADD COLUMN assignment_notice CHAR(36) NULL,
  ADD COLUMN assigned_at DATETIME(3) NULL,
  ADD INDEX idx_assignment_notice (assignee_id, assignment_notice);
