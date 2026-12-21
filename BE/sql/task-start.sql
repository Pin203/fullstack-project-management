-- Chạy sau task-deadline.sql
ALTER TABLE tasks ADD COLUMN start_date DATE NULL DEFAULT NULL,
  ADD CONSTRAINT chk_task_dates CHECK (start_date <= due_date);
