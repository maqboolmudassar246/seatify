-- =====================================================================
--  Seatify — Sample seed data only (run AFTER migrations 001-003)
--  Usage:  mysql -u root -p seatify < database/seed.sql
-- =====================================================================

-- Roles
INSERT IGNORE INTO roles (name, description) VALUES
  ('ADMIN',        'Full system access'),
  ('HOD',          'Head of department — exam input & approval'),
  ('EXAM_CELL',    'Examination cell operator'),
  ('INVIGILATOR',  'Faculty assigned to room duty'),
  ('VIEWER',       'Read-only viewer (e.g. student portal)');

-- Institution
INSERT IGNORE INTO institutions (code, name, short_name, city, state, email, established_year)
VALUES ('SU-001', 'Baba Ghulam Shah Badshah University', 'BGSBU', 'Rajouri', 'Jammu and Kashmir',
        'exam.cell@bgsbu.edu.in', 2002);

-- Departments
INSERT IGNORE INTO departments (institution_id, code, name, hod_name, hod_email) VALUES
  (1, 'CSE',  'Computer Science & Engineering', 'Dr. A. Sharma',  'hod.cse@bgsbu.edu.in'),
  (1, 'ITE',  'Information Technology',         'Dr. M. Patel',   'hod.ite@bgsbu.edu.in'),
  (1, 'IMCA', 'Integrated MCA',                 'Dr. R. Iyer',    'hod.imca@bgsbu.edu.in'),
  (1, 'CS',   'Computer Studies',               'Dr. S. Khan',    'hod.cs@bgsbu.edu.in');

-- Programs
INSERT IGNORE INTO programs (department_id, code, name, level, duration_years, total_semesters) VALUES
  (1, 'BTECH-AIML', 'B.Tech AI/ML',           'UG', 4, 8),
  (2, 'BTECH-IT',   'B.Tech Information Tech','UG', 4, 8),
  (3, 'IMCA',       'Integrated MCA',         'UG', 5, 10),
  (4, 'BCA',        'Bachelor of Computer App','UG', 3, 6);

-- Branches
INSERT IGNORE INTO branches (program_id, code, name, intake_capacity) VALUES
  (1, 'CSE',  'CSE — AI/ML Specialization', 60),
  (2, 'ITE',  'IT Engineering',             60),
  (3, 'IMCA', 'Integrated MCA',             60),
  (4, 'CS',   'Computer Studies',           60);

-- Academic year + semesters
INSERT IGNORE INTO academic_years (label, start_date, end_date, is_current) VALUES
  ('2024-2025', '2024-07-01', '2025-06-30', TRUE);

INSERT IGNORE INTO semesters (academic_year_id, number, term, start_date, end_date) VALUES
  (1, 1, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 2, 'EVEN', '2025-01-05', '2025-06-30'),
  (1, 3, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 4, 'EVEN', '2025-01-05', '2025-06-30'),
  (1, 5, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 6, 'EVEN', '2025-01-05', '2025-06-30'),
  (1, 7, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 8, 'EVEN', '2025-01-05', '2025-06-30');

-- Subjects
INSERT IGNORE INTO subjects (branch_id, semester_number, course_code, course_title, credits, course_type) VALUES
  (1, 2, 'CS201', 'Data Structures',         4.0, 'CORE'),
  (1, 4, 'CS401', 'Operating Systems',       4.0, 'CORE'),
  (1, 6, 'CS601', 'Machine Learning',        3.0, 'CORE'),
  (3, 6, 'IM601', 'Software Engineering',    3.0, 'CORE'),
  (2, 8, 'CS801', 'Deep Learning',           3.0, 'ELECTIVE'),
  (4, 4, 'CS402', 'Database Management Sys', 4.0, 'CORE');

-- Faculty
INSERT IGNORE INTO faculty (department_id, emp_code, full_name, designation, email) VALUES
  (1, 'F-101', 'Prof. K. Reddy',  'Associate Professor', 'k.reddy@bgsbu.edu.in'),
  (1, 'F-102', 'Prof. N. Verma',  'Assistant Professor', 'n.verma@bgsbu.edu.in'),
  (2, 'F-201', 'Prof. P. Singh',  'Associate Professor', 'p.singh@bgsbu.edu.in'),
  (3, 'F-301', 'Prof. R. Menon',  'Professor',           'r.menon@bgsbu.edu.in');

-- Users (placeholder hashes — replace in production with real bcrypt hashes)
INSERT IGNORE INTO users (institution_id, department_id, full_name, email, password_hash, role_id) VALUES
  (1, NULL, 'System Administrator', 'admin@bgsbu.edu.in',
   '$2b$10$placeholder.hash.replace.in.production', 1),
  (1, 1,    'CSE HOD',               'hod.cse@bgsbu.edu.in',
   '$2b$10$placeholder.hash.replace.in.production', 2);

-- Rooms
INSERT IGNORE INTO rooms (institution_id, code, name, building, floor_no, rows_count, cols_count, capacity, room_type) VALUES
  (1, 'A-101', 'Hall A-101', 'Block A', 1, 6, 6, 36, 'HALL'),
  (1, 'A-102', 'Hall A-102', 'Block A', 1, 6, 6, 36, 'HALL'),
  (1, 'B-203', 'Lab B-203',  'Block B', 2, 5, 6, 30, 'LAB'),
  (1, 'C-301', 'Hall C-301', 'Block C', 3, 7, 8, 56, 'HALL');

-- Flat exams
INSERT IGNORE INTO exams (external_id, exam_date, exam_time, course_title, course_code, semester, branch, program, total_students, roll_year) VALUES
  ('ex-1', '2025-05-12', '10:00 AM - 1:00 PM', 'Data Structures',   'CS201', 2, 'CSE',  'B.Tech AI/ML',         30, '2024'),
  ('ex-2', '2025-05-12', '10:00 AM - 1:00 PM', 'Operating Systems', 'CS401', 4, 'CSE',  'B.Tech AI/ML',         28, '2023'),
  ('ex-3', '2025-05-12', '10:00 AM - 1:00 PM', 'Machine Learning',  'CS601', 6, 'IMCA', 'Integrated MCA',       25, '2022'),
  ('ex-4', '2025-05-13', '2:00 PM - 5:00 PM',  'Deep Learning',     'CS801', 8, 'ITE',  'B.Tech Information Tech', 20, '2021');

-- Exam sessions
INSERT IGNORE INTO exam_sessions
  (academic_year_id, semester_id, exam_type, exam_date, start_time, end_time, time_label, status, created_by)
VALUES
  (1, 2, 'END_TERM', '2025-05-12', '10:00:00', '13:00:00', '10:00 AM - 1:00 PM', 'PUBLISHED', 1),
  (1, 4, 'END_TERM', '2025-05-12', '10:00:00', '13:00:00', '10:00 AM - 1:00 PM', 'PUBLISHED', 1),
  (1, 8, 'END_TERM', '2025-05-13', '14:00:00', '17:00:00', '2:00 PM - 5:00 PM',  'PUBLISHED', 1);

INSERT IGNORE INTO exam_subjects (exam_session_id, subject_id, branch_id, semester_number, total_students, roll_year)
VALUES
  (1, 1, 1, 2, 30, '2024'),
  (2, 2, 1, 4, 28, '2023'),
  (3, 5, 2, 8, 20, '2021');

SELECT 'Seed data inserted' AS status;
