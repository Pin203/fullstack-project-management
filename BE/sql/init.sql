-- Chỉ nhập một lần vào database trống. Không chạy thêm các migration đã có trong bản này.
SET NAMES utf8mb4;

CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `avatar` blob DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `workspaces` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `owner_id` varchar(36) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_workspace_owner` (`owner_id`),
  CONSTRAINT `fk_workspace_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `memberships` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `workspace_id` varchar(36) NOT NULL,
  `role` varchar(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_workspace` (`user_id`,`workspace_id`),
  KEY `workspace_id` (`workspace_id`),
  CONSTRAINT `memberships_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `memberships_ibfk_2` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `invitations` (
  `id` varchar(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `workspace_id` varchar(36) NOT NULL,
  `role` varchar(20) NOT NULL,
  `invited_by` varchar(36) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_email_workspace` (`email`,`workspace_id`),
  KEY `workspace_id` (`workspace_id`),
  KEY `invited_by` (`invited_by`),
  CONSTRAINT `invitations_ibfk_1` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`),
  CONSTRAINT `invitations_ibfk_2` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `projects` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `workspace_id` varchar(36) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `workspace_id` (`workspace_id`),
  CONSTRAINT `projects_ibfk_1` FOREIGN KEY (`workspace_id`) REFERENCES `workspaces` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `boards` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `project_id` varchar(36) NOT NULL,
  `visibility` enum('workspace','private') NOT NULL DEFAULT 'private',
  PRIMARY KEY (`id`),
  KEY `project_id` (`project_id`),
  CONSTRAINT `boards_ibfk_1` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `board_members` (
  `board_id` varchar(36) NOT NULL,
  `membership_id` varchar(36) NOT NULL,
  `role` enum('viewer','member','admin') NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`board_id`,`membership_id`),
  KEY `membership_id` (`membership_id`),
  CONSTRAINT `board_members_ibfk_1` FOREIGN KEY (`board_id`) REFERENCES `boards` (`id`) ON DELETE CASCADE,
  CONSTRAINT `board_members_ibfk_2` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `lists` (
  `id` char(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `board_id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(100) NOT NULL,
  `position` int(10) unsigned NOT NULL,
  `is_done` tinyint(1) NOT NULL DEFAULT 0,
  `legacy_status` varchar(32) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `board_list` (`board_id`,`id`),
  CONSTRAINT `lists_ibfk_1` FOREIGN KEY (`board_id`) REFERENCES `boards` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `tasks` (
  `id` varchar(36) NOT NULL,
  `title` varchar(255) NOT NULL,
  `status` varchar(20) DEFAULT 'todo',
  `board_id` varchar(36) NOT NULL,
  `assignee_id` varchar(36) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `position` int(11) NOT NULL DEFAULT 0,
  `description` text DEFAULT NULL,
  `list_id` char(36) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
  `due_date` date DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `assignment_notice` char(36) DEFAULT NULL,
  `assigned_at` datetime(3) DEFAULT NULL,
  `labels` set('urgent','bug','feature','review','docs','idea') NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `board_id` (`board_id`),
  KEY `assignee_id` (`assignee_id`),
  KEY `fk_tasks_board_list` (`board_id`,`list_id`),
  KEY `idx_assignment_notice` (`assignee_id`,`assignment_notice`),
  CONSTRAINT `fk_tasks_board_list` FOREIGN KEY (`board_id`, `list_id`) REFERENCES `lists` (`board_id`, `id`),
  CONSTRAINT `tasks_ibfk_1` FOREIGN KEY (`board_id`) REFERENCES `boards` (`id`),
  CONSTRAINT `tasks_ibfk_2` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`),
  CONSTRAINT `chk_task_dates` CHECK (`start_date` <= `due_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `task_checklist` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `task_id` varchar(36) NOT NULL,
  `title` varchar(255) NOT NULL,
  `done` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `task_id` (`task_id`),
  CONSTRAINT `task_checklist_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `comments` (
  `id` varchar(36) NOT NULL,
  `content` text NOT NULL,
  `task_id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `task_id` (`task_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`),
  CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `task_activities` (
  `id` varchar(50) NOT NULL,
  `task_id` varchar(50) NOT NULL,
  `user_id` varchar(50) DEFAULT NULL,
  `type` varchar(20) NOT NULL,
  `from_value` varchar(255) DEFAULT NULL,
  `to_value` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
