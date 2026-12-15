# Project memory

## Product intent & audience

- **TaskFlow – Smart Task Manager**: vanilla HTML/CSS/JS task manager (no frameworks, no paid APIs).
- Features: dashboard stats, add/edit/delete tasks, priorities (Low/Medium/High), deadlines, search/filter, mark complete, Local Storage persistence.
- Audience: general users wanting a simple, self-contained productivity tool that works offline via Local Storage.

## Brand personality & voice

- Professional, modern, clean — a serious productivity tool, not playful.
- UI copy should be concise and functional (e.g., "Due today", "Overdue by 2 days").

## Visual design & UX direction

- Dashboard layout: header + stat cards (Total, Pending, Completed, Overdue) at top, task form, then toolbar (search, filter chips All/Pending/Completed/Overdue, sort dropdown), then task list.
- Priority shown via badges; completed tasks styled as done; overdue tasks get a red accent edge on the row.
- Deadline labels are humanized ("Due today", "Due in 3 days").
- Dark mode toggle in header, persisted between visits.
- Responsive: stats collapse to 2-across grid and form stacks vertically on mobile.
- Every button must be functional; delete asks for confirmation.

## Decisions, constraints & rationale

- **Local Storage is the sole persistence layer** — explicitly requested; no backend or database.
- Three-file structure: `index.html` (structure), `style.css` (design system + responsive rules), `main.js` (all logic: load/save, CRUD, toggle, filter, sort, render).
- Four sample tasks seed on first visit only — one completed, one overdue — to demonstrate all task states.
- Sort options: newest, deadline, priority. Search matches title and notes.
- Editing reuses the add-task form in a "Save changes" mode with cancel button.
- Production build verified passing; a leftover starter file was removed.

## Open questions & assumptions

- Single-user, single-device usage assumed (Local Storage scope).
- Sample tasks may need clearing behavior or a "reset" option if users want a blank slate — not yet decided.
- No drag-and-drop reordering or subtasks; could be future enhancements if requested.