# AI Prompts and Usage

I used AI as a development assistant throughout the development of TaskFlow. My goal was not to generate the entire application in one step, but to use AI to brainstorm solutions, evaluate technical decisions, understand implementation trade-offs, debug issues, and improve code quality.

I worked incrementally, reviewing the suggestions and adapting them to the project's requirements and existing architecture.

The following are representative prompts grouped by the objectives for which I used AI.

---

## 1. Understanding Requirements and Planning the Project

### Prompt

I am building a project and task management application called TaskFlow. Before starting implementation, help me break down the requirements into functional modules and development phases.

Identify the mandatory features, their dependencies, and the correct implementation order. Separate core requirements from optional stretch features. Also suggest a realistic development roadmap that prioritizes a working application over unnecessary complexity.

Do not start generating code yet. First help me understand the scope, identify potential technical challenges, and make architectural decisions.

### What I got

AI helped me organize the assignment into major modules:

- Authentication and role-based authorization.
- Project and membership management.
- Task management and lifecycle transitions.
- Task assignments and dependencies.
- Filtering, sorting, pagination, and bulk operations.
- Dashboard and analytics.
- Activity history, comments, and overdue alerts.

It also helped identify dependencies between modules and suggested implementing foundational features before dependent functionality.

### What I corrected

I kept the development focused on mandatory requirements and avoided spending time on optional features before the core application was functional.

I also treated the roadmap as a guide rather than blindly following every suggestion.

---

## 2. Brainstorming and Choosing the Technology Stack

### Prompt

Help me evaluate a suitable technology stack for TaskFlow.

The application needs authentication, role-based access, relational data, many-to-many relationships, task dependencies, activity history, filtering, pagination, and dashboard analytics.

Compare PostgreSQL with MongoDB and Prisma ORM with writing database queries manually. Consider maintainability, data consistency, development speed, and future scalability.

I want a stack that is practical for a small full-stack application but follows good software engineering practices.

Explain the reasoning behind each recommendation rather than simply listing technologies.

### What I got

AI helped me evaluate the relational nature of the application and understand why PostgreSQL was a suitable choice.

The resulting stack included:

- React with Vite for the frontend.
- Node.js and Express for the backend.
- PostgreSQL for persistent storage.
- Prisma ORM for database access and migrations.
- JWT and bcrypt for authentication.
- Tailwind CSS and Lucide for the interface.
- Recharts for dashboard visualizations.

### What I corrected

I made the final technology choices based on the assignment requirements and the development environment.

I chose PostgreSQL and Prisma because the application has several related entities and requires reliable relational constraints and transactions.

---

## 3. Designing the Database Schema

### Prompt

Act as a senior backend engineer and help me design a normalized PostgreSQL database schema for TaskFlow using Prisma.

The application has two roles: MANAGER and MEMBER.

It requires users, projects, project memberships, tasks, task assignments, task dependencies, task history, comments, and overdue-alert dismissals.

Consider:
1. Many-to-many relationships.
2. Foreign key constraints.
3. Unique constraints.
4. Appropriate indexes for filtering and sorting.
5. Soft deletion of tasks.
6. Preserving historical activity.
7. Preventing invalid task dependencies.

Suggest the Prisma models and explain why each relationship is required. Avoid unnecessary fields and keep the schema aligned with the assignment requirements.

### What I got

AI helped me reason about the database entities and their relationships.

I developed a schema containing:

- User and Project.
- ProjectMember.
- Task and TaskAssignee.
- TaskDependency.
- TaskHistory.
- Comment.
- AlertDismissal.

It also helped identify useful indexes, unique constraints, and relationship behavior.

### What I corrected

I reviewed the generated schema against the actual requirements and adjusted the models and fields.

For example, I used separate join tables for project membership and task assignments instead of storing user IDs as simple arrays.

I also ensured that task deletion could be handled through a `deletedAt` field to preserve task records.

---

## 4. Designing Authentication and Role-Based Authorization

### Prompt

Help me design secure authentication and authorization for TaskFlow using Node.js, Express, PostgreSQL, Prisma, JWT, and bcrypt.

There are two roles: MANAGER and MEMBER.

Members should only access projects they belong to. Managers should have higher permissions, including project management and task deletion.

Design the registration and login flow, authentication middleware, role authorization middleware, and route protection.

Explain which checks must happen on the backend and why frontend-only role checks are insufficient.

Keep authentication and authorization separate, and avoid duplicating login logic for different roles.

### What I got

AI helped me structure authentication around:

- Password hashing with bcrypt.
- JWT generation and verification.
- Authentication middleware.
- Database-backed role verification.
- Role-based authorization middleware.
- Protected API routes.

It also helped me understand that hiding frontend controls is not a replacement for backend authorization.

### What I corrected

During development, I initially created manager accounts one by one through a seed script.

Later, I changed the approach and introduced a separate manager registration endpoint for authorized higher-level users, while keeping one common login endpoint for both managers and members.

I ensured that role assignment and permission checks were controlled by the backend.

---

## 5. Implementing the Task Lifecycle and Business Rules

### Prompt

Help me implement a robust task lifecycle for TaskFlow.

The valid statuses are:

BACKLOG → IN_PROGRESS → IN_REVIEW → DONE

A task can also become BLOCKED from IN_PROGRESS or IN_REVIEW. When unblocked, it should return to its previous status.

A completed task can be reopened. A task must not transition to DONE while it has unfinished blocking dependencies.

Design a backend service that validates every transition and rejects invalid operations.

Explain how to handle the previous status of a blocked task, dependency validation, and server-side enforcement.

Do not rely on frontend restrictions for business rules.

### What I got

AI helped me break the lifecycle into explicit transition rules and identify the need for backend validation.

It also helped me reason about storing the previous status of a blocked task and checking unfinished dependencies before allowing completion.

### What I corrected

I reviewed the suggested transition logic against the exact assignment requirements.

I ensured that the backend, rather than just the UI, controlled valid transitions and that blocked tasks could only be restored to their permitted previous statuses.

---

## 6. Implementing Task Dependencies and Preventing Cycles

### Prompt

In TaskFlow, tasks can depend on other tasks within the same project.

For example, Task B cannot be completed until Task A is completed.

Help me design the dependency model and implement backend validation for dependency creation.

The implementation must:
- Prevent dependencies between tasks from different projects.
- Prevent a task from depending on itself.
- Detect circular dependencies.
- Prevent completion when blocking tasks are unfinished.
- Keep dependency checks on the server.

Explain the graph traversal approach and its time complexity before providing the implementation.

### What I got

AI helped me understand how task dependencies form a directed graph and why cycle detection is necessary.

It also helped structure validation around project ownership, self-dependencies, and unfinished blockers.

### What I corrected

I checked the suggested logic against the actual Prisma relationships and integrated the validation into the existing task service rather than creating disconnected dependency logic.

---

## 7. Server-Side Filtering, Pagination, and Bulk Operations

### Prompt

Help me design scalable task-listing APIs for TaskFlow.

The task listing must support:
- Search by title and description.
- Project, status, assignee, and priority filters.
- Overdue filtering.
- Sorting by due date, priority, and updated date.
- Pagination with total record count.

Also design bulk operations for changing status, assignee, and due date.

Bulk operations must support partial success: if some tasks fail validation, the valid tasks should still be processed, and the response should explain the reason for each failure.

Suggest an appropriate API response structure and explain how to avoid moving all filtering logic to the frontend.

### What I got

AI helped me structure the listing APIs around database-level filtering and pagination.

It also helped me design a per-task result structure for bulk operations so that successful and unsuccessful updates could be reported separately.

### What I corrected

I aligned the query parameters and response format with the frontend API integration.

I also ensured that bulk operations validated task access and update rules individually rather than assuming that every selected task could be updated.

---

## 8. Debugging and Improving Implementation

### Prompt

I am debugging a backend feature in TaskFlow.

I will provide the relevant code, API request, response, and error message.

Do not immediately rewrite the entire implementation. First identify the root cause, explain why it happens, and suggest the smallest reliable correction.

Check for:
- Incorrect Prisma queries.
- Missing authorization checks.
- Incorrect relationship handling.
- Invalid request validation.
- Unexpected null values.
- Incorrect API response structures.

After explaining the issue, provide the corrected code and mention any edge cases I should test.

### What I got

AI helped me analyze implementation issues, understand errors, and identify possible corrections in backend services, Prisma queries, and API integration.

### What I corrected

I did not automatically accept every proposed solution. I compared suggestions with my existing code, tested the changes through API requests, and retained only the changes that produced the expected behavior.

---

## 9. Frontend Architecture and API Integration

### Prompt

Help me build a clean and maintainable React frontend for TaskFlow using Vite, React Router, Tailwind CSS, Axios, and Lucide icons.

The application should have:
- A common application layout.
- Sidebar navigation.
- Dynamic header breadcrumbs.
- Protected routes.
- Role-aware navigation.
- Dashboard.
- Projects and project details.
- Task listing and task details.
- My Tasks.
- Overdue alerts.

Use reusable components and keep API calls separate from page components.

The UI should be minimal and professional. Avoid unnecessary gradients, glassmorphism, excessive colors, and decorative effects.

Explain the component structure and integration approach before generating code.

### What I got

AI helped me structure the frontend into reusable layouts, pages, API services, authentication context, and protected routes.

It also helped implement the dashboard, project screens, task details, filters, bulk actions, and alert interfaces.

### What I corrected

I adjusted the UI and integration to match the actual API endpoints and response structures.

I also refined navigation and breadcrumbs so that the header reflects the current route instead of displaying a fixed title.

---

## 10. Dashboard Metrics and Overdue Alerts

### Prompt

Help me implement the TaskFlow dashboard and overdue-alert functionality.

The dashboard should display:
- Open tasks.
- Overdue tasks.
- Tasks due this week.
- Tasks completed this week.
- Status breakdown.
- Assignee breakdown.
- Completion trend for the last eight weeks.

Overdue alerts should show unfinished overdue tasks assigned to the current user.

Users should be able to dismiss an alert. A dismissed alert should reappear if the task's due date changes.

Design the backend queries and explain how to avoid exposing alerts belonging to other users.

### What I got

AI helped me organize dashboard information into summary metrics and breakdowns.

It also helped reason about alert visibility, user-specific dismissal, and the relationship between a dismissal and a task's due date.

### What I corrected

I checked the dashboard response against the assignment's required metrics and reviewed alert behavior for different users and task states.

I treated completed-this-week as a separate requirement from total completed tasks and kept the alert behavior tied to the assigned user and due date.

---

## 11. Incorrect or Incomplete AI Suggestion and How I Handled It

### Prompt

Generate dashboard metrics for TaskFlow, including open tasks, overdue tasks, tasks due this week, tasks completed this week, status breakdown, assignee breakdown, and an eight-week completion trend.

### What I got

The initial dashboard response included an overall `completedTasks` count. However, the assignment specifically required the number of tasks completed during the current week.

These metrics are not equivalent: the overall count includes tasks completed at any time, while the weekly metric must include only tasks completed during the current week.

### What I corrected

I identified the difference by comparing the API response with the assignment requirements.

I treated the weekly completion metric as a separate requirement and reviewed the dashboard query and response structure to ensure it could report the correct time period.

This was an example of why I validated AI-generated suggestions against the actual requirements instead of accepting them without review.

---

## Conclusion

I used AI throughout the development process as a brainstorming, planning, implementation, and debugging assistant.

The most useful part was discussing technical trade-offs and breaking complex requirements into smaller implementation steps.

I reviewed generated code and suggestions, integrated them into my existing architecture, and tested the resulting behavior.

AI accelerated parts of the development process, but the final implementation decisions, integration, testing, and corrections were part of my own development workflow.