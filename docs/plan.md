# Development Plan

This document explains how I organized the development of TaskFlow, the order in which I implemented its features, how my estimates compared with the actual work, and what I prioritized when time became limited.

## 1. How did I break the work into sessions?

I divided the development into multiple focused sessions instead of trying to build the entire application at once.

Each session focused on completing one major part of the application. I followed an incremental approach: first building the foundation, then implementing the core functionality, and finally connecting the frontend with the backend.

My development sessions were broadly organized as follows:

- **Session 1 – Project setup and database design:** Set up the backend, frontend, Docker PostgreSQL database, Prisma, and initial database schema.
- **Session 2 – Authentication and authorization:** Implemented user registration, login, JWT authentication, password hashing, role-based access, and manager account creation.
- **Session 3 – Project management:** Implemented project creation, editing, archiving, restoring, and project member management.
- **Session 4 – Task management:** Implemented task creation, editing, deletion, assignments, dependencies, and task status transitions.
- **Session 5 – Task listing and bulk operations:** Added server-side search, filters, sorting, pagination, bulk updates, and CSV export.
- **Session 6 – Dashboard and activity features:** Implemented dashboard metrics, task history, comments, and overdue alerts.
- **Session 7 – Frontend integration and refinement:** Connected the frontend pages with backend APIs and worked on task details, project members, My Tasks, filters, bulk actions, dashboard, alerts, and navigation.
- **Session 8 – Documentation and final preparation:** Focused on documenting the architecture, database schema, development plan, and architectural decisions. Deployment and final submission preparation remain to be completed.

I tested features incrementally using API requests and the frontend rather than waiting until the entire application was finished.

## 2. What order did I build in, and why that order?

I followed a dependency-based development order.

First, I established the database and backend foundation because almost every feature depends on users, projects, tasks, and their relationships.

Then I implemented authentication and authorization. This was important because TaskFlow has two roles, Manager and Member, with different permissions.

After authentication, I built project management because tasks belong to projects, and project membership determines which tasks users can access.

Next, I implemented task management, including assignments, dependencies, and lifecycle transitions. These are the core operations of the application.

Once the main task functionality was available, I implemented server-side filtering, sorting, pagination, bulk operations, and CSV export.

After that, I worked on dashboard metrics, activity history, comments, and overdue alerts because these features depend on task data and its lifecycle.

Finally, I connected and refined the frontend screens, added navigation and user-facing interactions, and started preparing the documentation.

This order helped me avoid building features before their underlying dependencies were ready. It also allowed me to test each major part independently.

## 3. What did I estimate versus what did it actually take?

Initially, I expected the basic setup, authentication, and CRUD functionality to take less time than the advanced task-management features.

However, the actual implementation took more effort in areas where multiple entities and permissions interacted.

The main differences were:

- **Database design:** The initial setup was relatively straightforward, but defining relationships between users, projects, tasks, assignments, dependencies, and history required more thought.
- **Authentication and authorization:** Basic login and registration were straightforward, but separating manager and member permissions required additional implementation.
- **Task lifecycle:** Implementing valid status transitions, blocked tasks, dependency checks, and restrictions on completing tasks required more effort than simple CRUD operations.
- **Task listing and bulk actions:** Server-side filtering, sorting, pagination, and partial-success handling introduced additional backend complexity.
- **Dashboard and alerts:** These features required combining information from multiple related records and handling conditions such as overdue tasks and dismissed alerts.
- **Frontend integration:** Connecting multiple screens to the backend and ensuring consistent loading, error, and navigation behavior took additional refinement.

Overall, I found that the basic CRUD operations were easier to estimate than features involving business rules, permissions, and relationships between entities.

## 4. What did I cut when I ran short?

When time became limited, I prioritized the mandatory assignment requirements over optional enhancements.

I focused on completing authentication, role-based permissions, project management, task management, lifecycle rules, assignments, filtering, bulk operations, dashboard metrics, activity history, comments, and overdue alerts.

I did not prioritize the optional stretch features, such as:

- Time tracking.
- Saved filters.
- Email digests.
- Custom fields.
- @Mentions.
- Advanced keyboard navigation.

I also kept deployment and final submission preparation as separate remaining tasks rather than expanding the application with additional features.

My main priority was to deliver a working application that satisfied the required functionality, maintained proper backend validation and authorization, and had a clear, maintainable structure.

## Conclusion

I approached TaskFlow incrementally, building the foundation first and adding features according to their dependencies.

The biggest learning from the development process was that implementing business rules and maintaining consistency across related entities requires more planning than simply creating CRUD endpoints.

When time became limited, I focused on the mandatory requirements and avoided spending time on optional features before the core application was complete.