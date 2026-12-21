-- Chạy một lần sau khi sao lưu. Thẻ hiện có chưa có hạn.
ALTER TABLE tasks ADD COLUMN due_date DATE NULL DEFAULT NULL;
