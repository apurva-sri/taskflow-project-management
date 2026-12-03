# Architecture Decision Records (ADRs)

This document records the important technical and architectural decisions made during the development of TaskFlow. It explains what was chosen, what alternatives were rejected, and why those decisions were made.

The purpose of these records is to make the reasoning behind the implementation clear and document how the project evolved.

---

## 1. PostgreSQL Instead of MongoDB

**Chose:** PostgreSQL as the primary database.

**Rejected:** MongoDB as the primary database.

**Why:**
TaskFlow contains several related entities, including users, projects, tasks, project memberships, task assignments, dependencies, comments, and activity history.

A relational database was a better fit because these entities have structured relationships and require data consistency.

PostgreSQL provides:
- Relational data modeling.
- Foreign key constraints.
- Transactions for operations involving multiple tables.
- Unique constraints and indexing.
- Reliable querying across related entities.

This makes PostgreSQL suitable for maintaining consistency in project membership, task assignments, dependencies, and activity history.

---

## 2. Prisma ORM Instead of Writing All Database Queries Manually

**Chose:** Prisma ORM with PostgreSQL.

**Rejected:** Writing all database queries manually using raw SQL.

**Why:**
Prisma provides a structured way to interact with the database through a generated client.

It also provides:
- Schema-based database modeling.
- Database migrations.
- Type-safe database queries.
- Easier relationship handling.
- Better maintainability as the application grows.

Using Prisma helped keep database operations organized and reduced repetitive SQL query-writing.

Raw SQL can still be useful for complex queries when necessary, but Prisma was selected as the primary database access layer.

---

## 3. Docker Compose for Local PostgreSQL Instead of Installing PostgreSQL Directly

**Chose:** Running PostgreSQL locally through Docker Compose.

**Rejected:** Depending entirely on a PostgreSQL installation directly on the development machine.

**Why:**
Docker provides an isolated and reproducible database environment.

It helps with:
- Keeping the database environment separate from the host machine.
- Managing database versions consistently.
- Starting and stopping the database easily.
- Simplifying local development setup.
- Making the project easier to run on another machine.

Docker Compose was used to configure and run the PostgreSQL container for TaskFlow.

---

## 4. Soft Deletion for Tasks Instead of Permanent Deletion

**Chose:** Soft deletion using the `deletedAt` field in the Task model.

**Rejected:** Permanently deleting tasks whenever a deletion request is made.

**Why:**
TaskFlow maintains activity history and needs to preserve important information about task operations.

Permanent deletion could remove information that may be useful for understanding previous activity.

Soft deletion allows a task to be excluded from normal application listings while retaining its database record.

The `deletedAt` field records whether a task has been deleted.

This approach helps preserve historical information and supports better data traceability.

---

## 5. Separate Join Tables for Project Membership and Task Assignments

**Chose:** Dedicated relational models:
- `ProjectMember`
- `TaskAssignee`

**Rejected:** Storing project member IDs and task assignee IDs as simple arrays inside Project and Task records.

**Why:**
TaskFlow supports many-to-many relationships.

A user can belong to multiple projects, and a project can have multiple members. Similarly, a task can have multiple assignees.

Separate join tables provide:
- Proper relational integrity.
- Unique constraints to prevent duplicate memberships and assignments.
- Foreign key relationships.
- Additional metadata such as `joinedAt`, `assignedAt`, and `assignedById`.
- Easier querying and filtering.

This structure also makes it easier to remove a project member and manage their task assignments consistently.

---

## 6. Manager Account Creation: From Manual Seeding to a Separate Registration Endpoint

**Chose:** Initially, create manager accounts manually using a seed script, while keeping the normal registration flow for members.

**Rejected:** Allowing managers to register through the same public registration endpoint as members.

**Why:**
Manager accounts have higher authority than member accounts and should not be created through the regular member registration process.

Initially, manually running a seed script provided control over manager account creation. However, creating manager accounts one by one through a script was less convenient.

**Later reversed:**
During development, I changed the manager account creation approach. Instead of relying only on a seed script to create manager accounts one by one, I implemented a separate manager registration endpoint.

The application now has:
- A separate, manager-only endpoint (`POST /api/users/managers`, protected by `authenticate` + `authorizeRoles("MANAGER")`) so an existing manager can create another manager directly from the **Members** page (`/members`).
- A public registration endpoint (`POST /api/auth/register`) locked to the `MEMBER` role.
- A shared login endpoint (`POST /api/auth/login`) for both managers and members.

The initial manager is seeded via `npm run seed:manager`, and from there any authenticated manager can provision additional managers without running CLI scripts. Both roles use the same login process, and the authenticated user's role determines their permissions.

**Reason for the change:**
The separate manager registration endpoint makes manager account creation more convenient while maintaining a distinction between manager and member registration.

Keeping one common login endpoint avoids duplicating authentication logic. Authorization is handled separately based on the user's role.

---

## Summary

These decisions shaped the architecture and implementation of TaskFlow.

The project uses PostgreSQL and Prisma for relational data management, Docker Compose for local database setup, soft deletion for preserving task records, and dedicated join tables for many-to-many relationships.

The authentication design also evolved during development. Manager account creation moved from manual seed scripts to a separate registration endpoint, while login remained common for both roles.

These decisions were made to improve maintainability, data consistency, access control, and the overall organization of the application.