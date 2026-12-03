# TaskFlow — Database Schema Documentation

## 1. Overview

TaskFlow uses **PostgreSQL** as its relational database and **Prisma ORM** for database access and schema management.

The database is designed to support project management, task tracking, user assignments, task dependencies, activity history, comments, and overdue notifications.

The schema uses UUIDs as primary keys, relational constraints to maintain data integrity, and indexes to improve query performance.

## 2. Database Models

The database contains the following models:

| Model | Purpose |
|---|---|
| User | Stores user accounts and roles |
| Project | Stores project information and ownership |
| ProjectMember | Manages project membership |
| Task | Stores tasks and their lifecycle information |
| TaskAssignee | Manages task assignments |
| TaskDependency | Stores relationships between dependent tasks |
| TaskHistory | Records task activity and changes |
| Comment | Stores task comments |
| AlertDismissal | Tracks dismissed overdue alerts |

## 3. Entity Relationships

### User and Project
- A user can own multiple projects.
- Each project has one owner.
- Users can participate in multiple projects through ProjectMember.
- A project can have multiple members.

### Project and Task
- A project can contain multiple tasks.
- Each task belongs to one project.
- Tasks retain their project association even when soft-deleted.

### User and Task
- A user can create multiple tasks.
- A task can have multiple assignees.
- A user can be assigned to multiple tasks.
- TaskAssignee records who assigned a user and when.

### Task Dependencies
- Tasks can depend on other tasks.
- TaskDependency stores the relationship between a task and its prerequisite task.
- A composite unique constraint prevents duplicate dependency relationships.
- The backend handles dependency validation and cycle detection.

### Task History and Comments
- A task can have multiple history records.
- A history record can reference the user who performed the action.
- A task can have multiple comments.
- Each comment has an author.

### Overdue Alert Dismissals
- A user can dismiss an overdue alert for a task.
- The dismissed due date is stored so that a changed due date can make the alert eligible to appear again.

## 4. Enums

### Role

Defines the access level of a user.

- `MANAGER` — Can manage projects and perform manager-authorized operations.
- `MEMBER` — Can access projects they belong to and work on assigned tasks according to permissions.

The default role is `MEMBER`.

### TaskStatus

Defines the task lifecycle:

- `BACKLOG`
- `IN_PROGRESS`
- `IN_REVIEW`
- `DONE`
- `BLOCKED`

The backend validates status transitions and prevents invalid lifecycle changes.

A blocked task stores its previous eligible status in `blockedFromStatus` so it can return to that status when unblocked.

### Priority

Defines task priority:

- `LOW`
- `MEDIUM`
- `HIGH`
- `URGENT`

The default priority is `MEDIUM`.

### HistoryEventType

Defines the types of events recorded in task history:

- `TASK_CREATED`
- `FIELD_CHANGED`
- `ASSIGNED`
- `UNASSIGNED`
- `COMMENT_ADDED`
- `STATUS_CHANGED`
- `TASK_DELETED`

## 5. Model Details

### User

Stores registered users.

Important fields:
- `id` — UUID primary key.
- `name` — User's name.
- `email` — Unique email address.
- `passwordHash` — Hashed password.
- `role` — Manager or Member.
- `createdAt` and `updatedAt` — Account timestamps.

The password is stored as a hash, not as plain text.

### Project

Stores project information.

Important fields:
- `id` — UUID primary key.
- `key` — Unique project identifier.
- `name` — Project name.
- `description` — Optional project description.
- `ownerId` — Project owner's user ID.
- `isArchived` — Indicates whether the project is archived.

Archiving preserves project records instead of permanently deleting them.

### ProjectMember

Implements the many-to-many relationship between users and projects.

Important fields:
- `projectId`
- `userId`
- `joinedAt`

The combination of `projectId` and `userId` is unique, preventing duplicate memberships.

### Task

Stores task information and lifecycle state.

Important fields:
- `projectId` — Associated project.
- `title` and `description` — Task details.
- `status` — Current lifecycle status.
- `priority` — Task priority.
- `dueDate` — Optional deadline.
- `blockedFromStatus` — Previous status to restore after unblocking.
- `createdById` — User who created the task.
- `deletedAt` — Soft deletion timestamp.

Soft deletion preserves task records and their associated history.

### TaskAssignee

Implements the many-to-many relationship between tasks and users.

Important fields:
- `taskId`
- `userId`
- `assignedById`
- `assignedAt`

A unique constraint on `taskId` and `userId` prevents duplicate assignments.

### TaskDependency

Stores task dependency relationships.

Important fields:
- `taskId`
- `blockedByTaskId`
- `createdAt`

A unique constraint prevents duplicate dependency records.

The application validates that dependencies belong to the same project and prevents dependency cycles.

### TaskHistory

Stores an append-only record of task activity.

Important fields:
- `taskId`
- `actorId`
- `eventType`
- `field`
- `oldValue`
- `newValue`
- `metadata`
- `createdAt`

JSON fields allow the system to record different types of changes without requiring a separate history table for every event.

History is intended to be immutable: the application exposes read-only history access and does not provide update or delete operations.

### Comment

Stores comments associated with tasks.

Important fields:
- `taskId`
- `authorId`
- `content`
- `createdAt`

Comments are associated with their author and task.

### AlertDismissal

Stores user-specific overdue alert dismissal information.

Important fields:
- `taskId`
- `userId`
- `dismissedDueDate`
- `dismissedAt`

The combination of `taskId` and `userId` is unique.

Storing `dismissedDueDate` allows the application to determine whether a previously dismissed alert should become visible again after the task's due date changes.

## 6. Indexing Strategy

Indexes are added to frequently queried fields to improve database query performance.

| Model | Indexed fields |
|---|---|
| User | role |
| Project | ownerId, isArchived |
| ProjectMember | userId |
| Task | projectId, status, priority, dueDate, updatedAt, deletedAt |
| TaskAssignee | userId |
| TaskDependency | blockedByTaskId |
| TaskHistory | taskId + createdAt, actorId |
| Comment | taskId + createdAt |
| AlertDismissal | userId |

Unique constraints are also used for email addresses, project keys, memberships, assignments, dependencies, and alert dismissals.

## 7. Data Integrity and Design Decisions

### UUID Primary Keys
UUIDs are used as primary keys to provide unique identifiers across database records.

### Relational Constraints
Foreign keys maintain relationships between users, projects, tasks, assignments, and activity records.

### Soft Deletion
Tasks use the `deletedAt` field instead of immediate physical deletion. This helps preserve associated records and historical information.

Projects use `isArchived` to retain completed or inactive project records.

### Immutable Activity History
Task history is designed as an append-only audit trail. The backend should only create and read history records, never update or delete them.

### Task Dependency Validation
The database prevents duplicate dependency links. Additional business rules, including cycle detection and same-project validation, are enforced in the application layer.

### Alert Dismissal Tracking
Dismissals are stored per user and task, with the due date captured at dismissal time. This supports reappearing alerts when a task's deadline changes.

## 8. Database Technology

- **Database:** PostgreSQL
- **ORM:** Prisma
- **Schema language:** Prisma Schema Language
- **Primary key strategy:** UUID
- **Relationships:** Relational foreign keys
- **Migrations:** Prisma Migrate

The Prisma schema is maintained as the source of truth for database structure and migrations.