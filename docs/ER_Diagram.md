                    +----------------+
                    |     User       |
                    +----------------+
                    | id             |
                    | name           |
                    | email          |
                    | password_hash  |
                    | role           |
                    +----------------+
                       ▲         ▲
          created_by   │         │ assigned_to
                       │         │
                       │         │
               +------------------------+
               |         Bug            |
               +------------------------+
               | id                     |
               | title                  |
               | description            |
               | severity               |
               | priority               |
               | status                 |
               | created_at             |
               | updated_at             |
               | resolved_at            |
               | project_id             |
               | module_id              |
               +------------------------+
                   ▲              ▲
                   │              │
                   │              │
          +--------+              +---------+
          |                                 |
          |                                 |
+----------------+                 +----------------+
|   Project      |                 |    Module      |
+----------------+                 +----------------+
| id             |                 | id             |
| name           |                 | project_id     |
| description    |                 | name           |
+----------------+                 | description    |
                                   +----------------+

          Bug
           │
           │
      +----+------+
      |           |
      |           |
+-------------+ +----------------+
|  Comment    | | ActivityLog    |
+-------------+ +----------------+
| id          | | id             |
| bug_id      | | bug_id         |
| user_id     | | user_id        |
| comment     | | action         |
| created_at  | | old_value      |
+-------------+ | new_value      |
                | created_at     |
                +----------------+

Table	      Purpose
User	      Authentication and user roles
Project	      Supports multiple software projects
Module	      Groups bugs by software component and enables prediction
Bug	          Stores all bug information
Comment	      Team collaboration and discussion
ActivityLog	  Audit trail and bug history