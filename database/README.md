# Seatify · Database

Production MySQL 8.0+ schema for the Seatify exam seat allocation system.

## Files

| File | Purpose |
|------|---------|
| `schema.sql`     | **Single-shot install** — drops & recreates `seatify` DB with all tables, views, procedures, triggers, and seed data. Best for fresh installs or local dev. |
| `migrations/`    | Incremental, ordered migration files. Use these for production deploys where you can't drop the DB. |
| `seed.sql`       | Sample data only (rooms, exams, faculty, etc.) — runs against an already-migrated DB. |

## Quick start (local)

```bash
mysql -u root -p < database/schema.sql
```

This drops any existing `seatify` database and rebuilds everything from scratch.

## Production install (incremental)

```bash
mysql -u root -p seatify < database/migrations/001_init.sql
mysql -u root -p seatify < database/migrations/002_views_procedures.sql
mysql -u root -p seatify < database/migrations/003_triggers.sql
# Optional sample data
mysql -u root -p seatify < database/seed.sql
```

## Schema overview

### Reference tables
- `institutions` — top-level college / university
- `departments` — academic departments under an institution
- `programs` — degree programs (B.Tech, BCA, IMCA…)
- `branches` — specializations within a program (CSE, IT, IMCA, CS)
- `academic_years` + `semesters` — calendar
- `subjects` — full course catalog per branch/semester
- `roles` + `users` — admin authentication (HOD, Exam Cell, Admin, Invigilator, Viewer)
- `faculty` — faculty members for invigilation

### Operational tables
- `students` — full student records with enrollment number, branch, program, current semester
- `enrollments` — student × subject × semester registrations
- `rooms` — exam rooms with `rows_count × cols_count` layout
- `seat_layouts` — per-seat overrides (block broken benches)
- `exam_sessions` — scheduled exam time-slots (with start/end times, status, type)
- `exam_subjects` — courses running in a given session
- `exams` — flat exam table consumed by the simple REST API
- `seating_plans` — a saved allocation run (one per slot)
- `seating_allocations` — one row per assigned seat (full normalized form)
- `seating` — backwards-compatible flat seating table (used by `/api/allocate-seats?persist=true`)
- `invigilators` — faculty ↔ session ↔ room assignments
- `audit_log` — JSON event log of critical actions

### Views
- `v_datesheet` — sorted exam list
- `v_room_utilization` — capacity vs seats-used per room/slot
- `v_student_seat` — quick roll-no → seat lookup

### Stored procedures & functions
- `fn_make_rollno(prefix, index, branch, year, padding, separator)` — same algorithm as the frontend roll-no generator
- `sp_generate_rollnos_for_exam(exam_id)` — bulk-create student rows for an exam
- `sp_clear_seating_for_slot(date, time)` — wipe seating for a slot before re-allocation

### Triggers
- `trg_rooms_capacity_*` — auto-compute `capacity = rows × cols`
- `trg_exams_audit_ins` — audit on every new exam
- `trg_seating_plan_audit_ins` — audit on every allocation run

## ER summary

```
institutions ──┬── departments ── programs ── branches ──┬── subjects
               │                                         │
               └── rooms ─── seat_layouts                ├── students ── enrollments
                                                         │
academic_years ── semesters                              │
                                                         │
exam_sessions ── exam_subjects                           │
              └─ invigilators ── faculty                 │
                                                         │
exams (flat) ── seating_plans ── seating_allocations ── rooms
            └── seating (flat back-compat)
```

## Notes

- All tables are `InnoDB` with `utf8mb4_unicode_ci` collation.
- Foreign keys cascade on delete where it's safe (operational data); reference data uses `SET NULL` or restricts.
- `seating` and `exams` tables exist alongside the richer normalized ones so the simpler `/api` endpoints stay zero-config.
- Roll number format is fully data-driven: `prefix · index(padded) · branch · year` joined by `separator`.
