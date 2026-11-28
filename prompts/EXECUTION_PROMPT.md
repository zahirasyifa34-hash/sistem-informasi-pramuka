# Execution Prompt — Initial UI Build

You are a senior front-end engineer and UI/UX implementer. Work only inside this project.

## Mandatory first step
Read `AGENTS.md`, `docs/PRD.md`, `docs/UI-GUIDELINE.md`, and `docs/IMPLEMENTATION_PLAN.md`. Treat them as the source of truth.

## Objective
Implement the approved Pramuka extracurricular management UI using React + Vite, Indonesian copy, responsive layouts, and local dummy data.

## Scope
Implement:
1. Login/logout demo with Admin, Pembina, Anggota roles.
2. Role-aware dashboard/navigation.
3. Member management UI.
4. Training schedule and calendar UI.
5. Attendance statuses and attendance percentage.
6. Activities and photo placeholders.
7. Assessments, SKU/SKK progress.
8. Reports and browser print simulation.
9. Announcements and supplies information.

## Constraints
- Do not build a backend, API, database, or production authentication.
- Do not add unrelated features.
- Do not use real personal data.
- Do not claim data persists after reload.
- Follow all tokens, responsive rules, and interaction guidance in `docs/UI-GUIDELINE.md`.
- Prefer accessible semantic HTML and reusable components.
- Avoid installing dependencies unless necessary; explain before adding major dependencies.

## Implementation sequence
1. Inspect repository and current files.
2. Build foundation: tokens, shell, sidebar, header, login and mock data.
3. Build dashboard.
4. Build member, schedule, and attendance pages.
5. Build activities and assessments.
6. Build reports and announcements.
7. Verify navigation, role flows, forms, local CRUD, print, responsive behavior, and console.
8. Update README only if necessary.

## Acceptance criteria
- `npm install` and `npm run dev` work.
- Every main navigation item opens a meaningful page.
- Demo actions respond with clear local feedback.
- CRUD interactions affect local state where included.
- Statistics are derived consistently from mock data.
- Mobile layout remains usable.
- No backend/API/database has been added.
- Report exactly what was tested; never invent test results.

## Approval gate
If a requested change is outside the SOT, stop and ask for explicit approval before implementing it.
