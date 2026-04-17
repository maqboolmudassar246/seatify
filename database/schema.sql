-- =====================================================================
--  SEATIFY — FULL DATABASE SCHEMA
--  File:    database/schema.sql
--  Engine:  MySQL 8.0+ (InnoDB, utf8mb4)
--  Run:     mysql -u root -p < database/schema.sql
--
--  Contents
--  --------
--   1. Database & session settings
--   2. Reference / master tables
--        institutions, departments, programs, branches, academic_years,
--        semesters, subjects, faculty, users, roles
--   3. Operational tables
--        students, enrollments, rooms, seat_layouts,
--        exam_sessions, exam_subjects, invigilators,
--        seating_plans, seating_allocations, audit_log
--   4. Indexes & foreign-key constraints
--   5. Views
--   6. Stored procedures & functions
--   7. Triggers
--   8. Sample seed data
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. DATABASE & SESSION SETTINGS
-- ---------------------------------------------------------------------
DROP DATABASE IF EXISTS seatify;
CREATE DATABASE seatify
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE seatify;

SET @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS;
SET FOREIGN_KEY_CHECKS = 0;
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';


-- ---------------------------------------------------------------------
-- 2. REFERENCE / MASTER TABLES
-- ---------------------------------------------------------------------

-- 2.1  Institutions  --------------------------------------------------
CREATE TABLE institutions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  code            VARCHAR(20)  NOT NULL UNIQUE,
  name            VARCHAR(150) NOT NULL,
  short_name      VARCHAR(40)  NOT NULL,
  address         VARCHAR(255) DEFAULT NULL,
  city            VARCHAR(80)  DEFAULT NULL,
  state           VARCHAR(80)  DEFAULT NULL,
  country         VARCHAR(80)  DEFAULT 'India',
  pincode         VARCHAR(15)  DEFAULT NULL,
  phone           VARCHAR(30)  DEFAULT NULL,
  email           VARCHAR(120) DEFAULT NULL,
  website         VARCHAR(150) DEFAULT NULL,
  logo_url        VARCHAR(255) DEFAULT NULL,
  established_year SMALLINT    DEFAULT NULL,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB COMMENT 'Top-level college / university entity';


-- 2.2  Departments  ---------------------------------------------------
CREATE TABLE departments (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  institution_id  INT NOT NULL,
  code            VARCHAR(20)  NOT NULL,
  name            VARCHAR(120) NOT NULL,
  hod_name        VARCHAR(120) DEFAULT NULL,
  hod_email       VARCHAR(120) DEFAULT NULL,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_dept_inst_code (institution_id, code),
  CONSTRAINT fk_dept_inst FOREIGN KEY (institution_id)
      REFERENCES institutions(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT 'Academic department under an institution';


-- 2.3  Programs (degree level)  --------------------------------------
CREATE TABLE programs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  department_id   INT NOT NULL,
  code            VARCHAR(20)  NOT NULL,
  name            VARCHAR(120) NOT NULL,           -- e.g. "B.Tech AI/ML"
  level           ENUM('UG','PG','DIPLOMA','PHD','OTHER') NOT NULL DEFAULT 'UG',
  duration_years  TINYINT      NOT NULL DEFAULT 4,
  total_semesters TINYINT      NOT NULL DEFAULT 8,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_prog_dept_code (department_id, code),
  CONSTRAINT fk_prog_dept FOREIGN KEY (department_id)
      REFERENCES departments(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT 'Degree program offered by a department';


-- 2.4  Branches (specializations within a program) -------------------
CREATE TABLE branches (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  program_id      INT NOT NULL,
  code            VARCHAR(20)  NOT NULL,           -- CSE, IMCA, ITE, CS
  name            VARCHAR(120) NOT NULL,
  intake_capacity INT          DEFAULT 60,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_branch_prog_code (program_id, code),
  CONSTRAINT fk_branch_prog FOREIGN KEY (program_id)
      REFERENCES programs(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT 'Specialization branch (CSE, IT, etc.)';


-- 2.5  Academic years  -----------------------------------------------
CREATE TABLE academic_years (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  label           VARCHAR(20)  NOT NULL UNIQUE,    -- "2024-2025"
  start_date      DATE         NOT NULL,
  end_date        DATE         NOT NULL,
  is_current      BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  CHECK (end_date > start_date)
) ENGINE=InnoDB;


-- 2.6  Semesters (per academic year)  --------------------------------
CREATE TABLE semesters (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  academic_year_id  INT NOT NULL,
  number            TINYINT NOT NULL,              -- 1..10
  term              ENUM('ODD','EVEN','SUMMER') NOT NULL,
  start_date        DATE NOT NULL,
  end_date          DATE NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_sem_year_num (academic_year_id, number),
  CONSTRAINT fk_sem_year FOREIGN KEY (academic_year_id)
      REFERENCES academic_years(id) ON DELETE CASCADE,
  CHECK (number BETWEEN 1 AND 10),
  CHECK (end_date > start_date)
) ENGINE=InnoDB;


-- 2.7  Subjects / courses  -------------------------------------------
CREATE TABLE subjects (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  branch_id       INT          NOT NULL,
  semester_number TINYINT      NOT NULL,           -- which semester offers it
  course_code     VARCHAR(20)  NOT NULL,           -- CS401
  course_title    VARCHAR(150) NOT NULL,
  credits         DECIMAL(3,1) DEFAULT 3.0,
  course_type     ENUM('CORE','ELECTIVE','LAB','PROJECT','AUDIT') DEFAULT 'CORE',
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_subj_branch_code (branch_id, course_code),
  CONSTRAINT fk_subj_branch FOREIGN KEY (branch_id)
      REFERENCES branches(id) ON DELETE CASCADE,
  CHECK (semester_number BETWEEN 1 AND 10)
) ENGINE=InnoDB COMMENT 'Course catalog per branch';


-- 2.8  Roles & Users (admin panel)  ----------------------------------
CREATE TABLE roles (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(40) NOT NULL UNIQUE,         -- ADMIN, HOD, EXAM_CELL, INVIGILATOR, VIEWER
  description VARCHAR(200) DEFAULT NULL
) ENGINE=InnoDB;

CREATE TABLE users (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  institution_id  INT NOT NULL,
  department_id   INT DEFAULT NULL,
  full_name       VARCHAR(120) NOT NULL,
  email           VARCHAR(120) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL,
  phone           VARCHAR(30)  DEFAULT NULL,
  role_id         INT NOT NULL,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMP    NULL DEFAULT NULL,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_inst FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_dept FOREIGN KEY (department_id)  REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_user_role FOREIGN KEY (role_id)        REFERENCES roles(id)
) ENGINE=InnoDB;


-- 2.9  Faculty  ------------------------------------------------------
CREATE TABLE faculty (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  department_id   INT NOT NULL,
  emp_code        VARCHAR(40) NOT NULL UNIQUE,
  full_name       VARCHAR(120) NOT NULL,
  designation     VARCHAR(80)  DEFAULT NULL,
  email           VARCHAR(120) DEFAULT NULL,
  phone           VARCHAR(30)  DEFAULT NULL,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_fac_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- 3. OPERATIONAL TABLES
-- ---------------------------------------------------------------------

-- 3.1  Students  ------------------------------------------------------
CREATE TABLE students (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  roll_no         VARCHAR(40)  NOT NULL UNIQUE,    -- "01-CSE-2023"
  enrollment_no   VARCHAR(40)  DEFAULT NULL UNIQUE,
  full_name       VARCHAR(120) DEFAULT NULL,
  email           VARCHAR(120) DEFAULT NULL,
  phone           VARCHAR(30)  DEFAULT NULL,
  gender          ENUM('M','F','O') DEFAULT NULL,
  dob             DATE DEFAULT NULL,
  branch_id       INT NOT NULL,
  program_id      INT NOT NULL,
  current_semester TINYINT NOT NULL,
  admission_year  SMALLINT NOT NULL,               -- 2023
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_stu_branch  FOREIGN KEY (branch_id)  REFERENCES branches(id),
  CONSTRAINT fk_stu_program FOREIGN KEY (program_id) REFERENCES programs(id),
  INDEX idx_stu_branch_sem (branch_id, current_semester),
  INDEX idx_stu_admyear (admission_year)
) ENGINE=InnoDB;


-- 3.2  Enrollments — student ↔ subject for the active semester  ------
CREATE TABLE enrollments (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  student_id      INT NOT NULL,
  subject_id      INT NOT NULL,
  semester_id     INT NOT NULL,
  status          ENUM('ENROLLED','DROPPED','COMPLETED') DEFAULT 'ENROLLED',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_enr_stu_subj_sem (student_id, subject_id, semester_id),
  CONSTRAINT fk_enr_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_enr_subject FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_enr_sem     FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- 3.3  Rooms  ---------------------------------------------------------
CREATE TABLE rooms (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  institution_id  INT NOT NULL,
  code            VARCHAR(40)  NOT NULL,           -- "A-101"
  name            VARCHAR(80)  NOT NULL,           -- "Hall A-101"
  building        VARCHAR(60)  DEFAULT NULL,
  floor_no        TINYINT      DEFAULT 0,
  rows_count      INT          NOT NULL,
  cols_count      INT          NOT NULL,
  capacity        INT          NOT NULL,           -- denormalized = rows*cols
  room_type       ENUM('CLASSROOM','HALL','LAB','AUDITORIUM') DEFAULT 'CLASSROOM',
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  notes           VARCHAR(255) DEFAULT NULL,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_room_inst_code (institution_id, code),
  CONSTRAINT fk_room_inst FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE,
  CHECK (rows_count BETWEEN 1 AND 30),
  CHECK (cols_count BETWEEN 1 AND 30),
  CHECK (capacity = rows_count * cols_count)
) ENGINE=InnoDB;


-- 3.4  Per-seat layout overrides (optional — block broken seats)  ----
CREATE TABLE seat_layouts (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  room_id     INT NOT NULL,
  seat_row    INT NOT NULL,
  seat_col    INT NOT NULL,
  is_blocked  BOOLEAN NOT NULL DEFAULT FALSE,      -- e.g. broken bench
  notes       VARCHAR(120) DEFAULT NULL,
  UNIQUE KEY uk_layout_seat (room_id, seat_row, seat_col),
  CONSTRAINT fk_layout_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- 3.5  Exam sessions (date+time slots)  ------------------------------
CREATE TABLE exam_sessions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  academic_year_id INT NOT NULL,
  semester_id     INT DEFAULT NULL,
  exam_type       ENUM('MID_TERM','END_TERM','SUPPLEMENTARY','QUIZ','PRACTICAL','OTHER')
                  NOT NULL DEFAULT 'END_TERM',
  exam_date       DATE         NOT NULL,
  start_time      TIME         NOT NULL,
  end_time        TIME         NOT NULL,
  time_label      VARCHAR(40)  NOT NULL,           -- "10:00 AM - 1:00 PM"
  status          ENUM('DRAFT','PUBLISHED','LOCKED','COMPLETED','CANCELLED')
                  NOT NULL DEFAULT 'DRAFT',
  notes           VARCHAR(255) DEFAULT NULL,
  created_by      INT DEFAULT NULL,                -- users.id
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_session_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id),
  CONSTRAINT fk_session_sem  FOREIGN KEY (semester_id)      REFERENCES semesters(id) ON DELETE SET NULL,
  CONSTRAINT fk_session_user FOREIGN KEY (created_by)       REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_session_date (exam_date),
  CHECK (end_time > start_time)
) ENGINE=InnoDB COMMENT 'A single examination time-slot';


-- 3.6  Exam subjects — which courses run in a given session  --------
CREATE TABLE exam_subjects (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  exam_session_id INT NOT NULL,
  subject_id      INT NOT NULL,
  branch_id       INT NOT NULL,
  semester_number TINYINT NOT NULL,
  total_students  INT NOT NULL DEFAULT 0,          -- expected count
  roll_prefix     VARCHAR(10)  DEFAULT NULL,
  roll_year       VARCHAR(4)   NOT NULL,
  roll_padding    TINYINT      NOT NULL DEFAULT 2,
  roll_separator  VARCHAR(2)   NOT NULL DEFAULT '-',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_exsub (exam_session_id, subject_id, branch_id),
  CONSTRAINT fk_exsub_session FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_exsub_subject FOREIGN KEY (subject_id)      REFERENCES subjects(id) ON DELETE CASCADE,
  CONSTRAINT fk_exsub_branch  FOREIGN KEY (branch_id)       REFERENCES branches(id),
  CHECK (semester_number BETWEEN 1 AND 10),
  CHECK (total_students BETWEEN 0 AND 1000)
) ENGINE=InnoDB;


-- 3.7  Backwards-compatible flat exams view-table ---------------------
--      This table is what the simpler /api endpoints use directly.
--      It mirrors exam_sessions × exam_subjects in flattened form.
CREATE TABLE exams (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  external_id     VARCHAR(40)  DEFAULT NULL UNIQUE,   -- frontend "ex-123…"
  exam_date       DATE         NOT NULL,
  exam_time       VARCHAR(40)  NOT NULL,
  course_title    VARCHAR(150) NOT NULL,
  course_code     VARCHAR(20)  NOT NULL,
  semester        TINYINT      NOT NULL,
  branch          VARCHAR(20)  NOT NULL,
  program         VARCHAR(60)  NOT NULL,
  total_students  INT          NOT NULL,
  roll_prefix     VARCHAR(10)  DEFAULT NULL,
  roll_year       VARCHAR(4)   NOT NULL,
  roll_padding    TINYINT      NOT NULL DEFAULT 2,
  roll_separator  VARCHAR(2)   NOT NULL DEFAULT '-',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_exams_date (exam_date),
  INDEX idx_exams_sem  (semester),
  INDEX idx_exams_slot (exam_date, exam_time)
) ENGINE=InnoDB COMMENT 'Flat exam table consumed by REST API';


-- 3.8  Seating plans (a saved allocation run) ------------------------
CREATE TABLE seating_plans (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  exam_date       DATE         NOT NULL,
  exam_time       VARCHAR(40)  NOT NULL,
  total_students  INT NOT NULL DEFAULT 0,
  total_seated    INT NOT NULL DEFAULT 0,
  total_unallocated INT NOT NULL DEFAULT 0,
  conflicts_count INT NOT NULL DEFAULT 0,
  algorithm       VARCHAR(40) NOT NULL DEFAULT 'roundrobin+backtrack',
  status          ENUM('DRAFT','PUBLISHED','LOCKED') NOT NULL DEFAULT 'DRAFT',
  generated_by    INT DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_plan_user FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY uk_plan_slot (exam_date, exam_time)
) ENGINE=InnoDB;


-- 3.9  Seating allocations (one row per seat) ------------------------
CREATE TABLE seating_allocations (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  seating_plan_id INT NOT NULL,
  exam_date       DATE         NOT NULL,
  exam_time       VARCHAR(40)  NOT NULL,
  room_id         INT          NOT NULL,
  seat_row        INT          NOT NULL,
  seat_col        INT          NOT NULL,
  roll_no         VARCHAR(40)  NOT NULL,
  semester        TINYINT      NOT NULL,
  branch          VARCHAR(20)  NOT NULL,
  course_code     VARCHAR(20)  DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_seat_plan FOREIGN KEY (seating_plan_id) REFERENCES seating_plans(id) ON DELETE CASCADE,
  CONSTRAINT fk_seat_room FOREIGN KEY (room_id)         REFERENCES rooms(id)         ON DELETE CASCADE,
  UNIQUE KEY uk_seat_room_pos (seating_plan_id, room_id, seat_row, seat_col),
  UNIQUE KEY uk_slot_roll     (exam_date, exam_time, roll_no),
  INDEX idx_seat_roll (roll_no),
  INDEX idx_seat_slot (exam_date, exam_time)
) ENGINE=InnoDB;

-- Backwards-compat alias used by simpler API code -----------
CREATE TABLE seating (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  exam_date  DATE        NOT NULL,
  exam_time  VARCHAR(40) NOT NULL,
  room_id    INT         NOT NULL,
  seat_row   INT         NOT NULL,
  seat_col   INT         NOT NULL,
  roll_no    VARCHAR(40) NOT NULL,
  semester   TINYINT     NOT NULL,
  branch     VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_seating_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
  UNIQUE KEY uk_seating_slot (exam_date, exam_time, room_id, seat_row, seat_col),
  UNIQUE KEY uk_seating_roll (exam_date, exam_time, roll_no),
  INDEX idx_seating_roll (roll_no)
) ENGINE=InnoDB;


-- 3.10  Invigilators per session+room  -------------------------------
CREATE TABLE invigilators (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  exam_session_id INT NOT NULL,
  room_id         INT NOT NULL,
  faculty_id      INT NOT NULL,
  role_in_room    ENUM('PRIMARY','SECONDARY','RELIEVER') DEFAULT 'PRIMARY',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_invig_session_room_fac (exam_session_id, room_id, faculty_id),
  CONSTRAINT fk_invig_session FOREIGN KEY (exam_session_id) REFERENCES exam_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_invig_room    FOREIGN KEY (room_id)         REFERENCES rooms(id)         ON DELETE CASCADE,
  CONSTRAINT fk_invig_faculty FOREIGN KEY (faculty_id)      REFERENCES faculty(id)       ON DELETE CASCADE
) ENGINE=InnoDB;


-- 3.11  Audit log ----------------------------------------------------
CREATE TABLE audit_log (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT DEFAULT NULL,
  action          VARCHAR(60)  NOT NULL,           -- "EXAM_CREATED", "PLAN_GENERATED"…
  entity_type     VARCHAR(40)  NOT NULL,           -- "exams", "seating_plans"…
  entity_id       VARCHAR(80)  DEFAULT NULL,
  payload_json    JSON         DEFAULT NULL,
  ip_address      VARCHAR(64)  DEFAULT NULL,
  user_agent      VARCHAR(255) DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_user   (user_id),
  INDEX idx_audit_time   (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;


-- ---------------------------------------------------------------------
-- 4. (constraints already inline above)
-- ---------------------------------------------------------------------

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;


-- ---------------------------------------------------------------------
-- 5. VIEWS
-- ---------------------------------------------------------------------

-- 5.1  Datesheet view — sorted exam list with branch/program names ----
CREATE OR REPLACE VIEW v_datesheet AS
SELECT
  e.id,
  e.exam_date,
  e.exam_time,
  e.semester,
  e.branch,
  e.program,
  e.course_code,
  e.course_title,
  e.total_students
FROM exams e
ORDER BY e.exam_date, e.exam_time, e.semester, e.branch;


-- 5.2  Per-room utilisation view --------------------------------------
CREATE OR REPLACE VIEW v_room_utilization AS
SELECT
  r.id        AS room_id,
  r.name      AS room_name,
  r.capacity  AS capacity,
  s.exam_date,
  s.exam_time,
  COUNT(s.id) AS seats_used,
  ROUND(COUNT(s.id) * 100.0 / r.capacity, 2) AS utilisation_pct
FROM rooms r
LEFT JOIN seating s ON s.room_id = r.id
GROUP BY r.id, s.exam_date, s.exam_time;


-- 5.3  Student seat lookup view ---------------------------------------
CREATE OR REPLACE VIEW v_student_seat AS
SELECT
  s.roll_no,
  s.semester,
  s.branch,
  s.exam_date,
  s.exam_time,
  r.name      AS room_name,
  s.seat_row,
  s.seat_col
FROM seating s
JOIN rooms r ON r.id = s.room_id;


-- ---------------------------------------------------------------------
-- 6. STORED PROCEDURES & FUNCTIONS
-- ---------------------------------------------------------------------

DELIMITER $$

-- 6.1  Generate a roll number from format parts -----------------------
DROP FUNCTION IF EXISTS fn_make_rollno $$
CREATE FUNCTION fn_make_rollno(
  p_prefix    VARCHAR(10),
  p_index     INT,
  p_branch    VARCHAR(20),
  p_year      VARCHAR(4),
  p_padding   TINYINT,
  p_separator VARCHAR(2)
) RETURNS VARCHAR(60)
DETERMINISTIC
BEGIN
  DECLARE v_num VARCHAR(10);
  SET v_num = LPAD(p_index, p_padding, '0');
  IF p_prefix IS NULL OR p_prefix = '' THEN
    RETURN CONCAT_WS(p_separator, v_num, p_branch, p_year);
  ELSE
    RETURN CONCAT_WS(p_separator, p_prefix, v_num, p_branch, p_year);
  END IF;
END $$

-- 6.2  Bulk-generate students for an exam row -------------------------
DROP PROCEDURE IF EXISTS sp_generate_rollnos_for_exam $$
CREATE PROCEDURE sp_generate_rollnos_for_exam(IN p_exam_id INT)
BEGIN
  DECLARE i INT DEFAULT 1;
  DECLARE v_total INT;
  DECLARE v_branch VARCHAR(20);
  DECLARE v_program VARCHAR(60);
  DECLARE v_sem TINYINT;
  DECLARE v_prefix VARCHAR(10);
  DECLARE v_year VARCHAR(4);
  DECLARE v_pad TINYINT;
  DECLARE v_sep VARCHAR(2);
  DECLARE v_branch_id INT;
  DECLARE v_program_id INT;

  SELECT total_students, branch, program, semester,
         roll_prefix, roll_year, roll_padding, roll_separator
    INTO v_total, v_branch, v_program, v_sem,
         v_prefix, v_year, v_pad, v_sep
  FROM exams WHERE id = p_exam_id;

  SELECT id INTO v_branch_id  FROM branches WHERE code = v_branch LIMIT 1;
  SELECT id INTO v_program_id FROM programs WHERE name = v_program LIMIT 1;

  WHILE i <= v_total DO
    INSERT IGNORE INTO students
      (roll_no, branch_id, program_id, current_semester, admission_year)
    VALUES
      (fn_make_rollno(v_prefix, i, v_branch, v_year, v_pad, v_sep),
       v_branch_id, v_program_id, v_sem, CAST(v_year AS UNSIGNED));
    SET i = i + 1;
  END WHILE;
END $$

-- 6.3  Clear a saved seating plan for one slot ------------------------
DROP PROCEDURE IF EXISTS sp_clear_seating_for_slot $$
CREATE PROCEDURE sp_clear_seating_for_slot(IN p_date DATE, IN p_time VARCHAR(40))
BEGIN
  DELETE FROM seating         WHERE exam_date = p_date AND exam_time = p_time;
  DELETE FROM seating_allocations WHERE exam_date = p_date AND exam_time = p_time;
  DELETE FROM seating_plans  WHERE exam_date = p_date AND exam_time = p_time;
END $$

DELIMITER ;


-- ---------------------------------------------------------------------
-- 7. TRIGGERS
-- ---------------------------------------------------------------------

DELIMITER $$

-- 7.1  Auto-set capacity = rows*cols on rooms insert/update -----------
DROP TRIGGER IF EXISTS trg_rooms_capacity_ins $$
CREATE TRIGGER trg_rooms_capacity_ins BEFORE INSERT ON rooms
FOR EACH ROW
BEGIN
  SET NEW.capacity = NEW.rows_count * NEW.cols_count;
END $$

DROP TRIGGER IF EXISTS trg_rooms_capacity_upd $$
CREATE TRIGGER trg_rooms_capacity_upd BEFORE UPDATE ON rooms
FOR EACH ROW
BEGIN
  SET NEW.capacity = NEW.rows_count * NEW.cols_count;
END $$

-- 7.2  Audit insertions on critical tables ----------------------------
DROP TRIGGER IF EXISTS trg_exams_audit_ins $$
CREATE TRIGGER trg_exams_audit_ins AFTER INSERT ON exams
FOR EACH ROW
BEGIN
  INSERT INTO audit_log (action, entity_type, entity_id, payload_json)
  VALUES ('EXAM_CREATED', 'exams', NEW.id,
          JSON_OBJECT('course_code', NEW.course_code,
                      'date', NEW.exam_date,
                      'time', NEW.exam_time,
                      'semester', NEW.semester,
                      'branch', NEW.branch,
                      'total_students', NEW.total_students));
END $$

DROP TRIGGER IF EXISTS trg_seating_plan_audit_ins $$
CREATE TRIGGER trg_seating_plan_audit_ins AFTER INSERT ON seating_plans
FOR EACH ROW
BEGIN
  INSERT INTO audit_log (action, entity_type, entity_id, payload_json)
  VALUES ('PLAN_GENERATED', 'seating_plans', NEW.id,
          JSON_OBJECT('date', NEW.exam_date, 'time', NEW.exam_time,
                      'seated', NEW.total_seated, 'conflicts', NEW.conflicts_count));
END $$

DELIMITER ;


-- ---------------------------------------------------------------------
-- 8. SAMPLE SEED DATA
-- ---------------------------------------------------------------------

-- 8.1 Roles
INSERT INTO roles (name, description) VALUES
  ('ADMIN',        'Full system access'),
  ('HOD',          'Head of department — exam input & approval'),
  ('EXAM_CELL',    'Examination cell operator'),
  ('INVIGILATOR',  'Faculty assigned to room duty'),
  ('VIEWER',       'Read-only viewer (e.g. student portal)');

-- 8.2 Institution
INSERT INTO institutions (code, name, short_name, city, state, email, established_year)
VALUES ('SU-001', 'Baba Ghulam Shah Badshah University', 'BGSBU', 'Rajouri', 'Jammu and Kashmir',
        'exam.cell@bgsbu.edu.in', 2002);

-- 8.3 Departments
INSERT INTO departments (institution_id, code, name, hod_name, hod_email) VALUES
  (1, 'CSE',  'Computer Science & Engineering', 'Dr. A. Sharma',  'hod.cse@bgsbu.edu.in'),
  (1, 'ITE',  'Information Technology',         'Dr. M. Patel',   'hod.ite@bgsbu.edu.in'),
  (1, 'IMCA', 'Integrated MCA',                 'Dr. R. Iyer',    'hod.imca@bgsbu.edu.in'),
  (1, 'CS',   'Computer Studies',               'Dr. S. Khan',    'hod.cs@bgsbu.edu.in');

-- 8.4 Programs
INSERT INTO programs (department_id, code, name, level, duration_years, total_semesters) VALUES
  (1, 'BTECH-AIML', 'B.Tech AI/ML',          'UG', 4, 8),
  (2, 'BTECH-IT',   'B.Tech Information Tech','UG', 4, 8),
  (3, 'IMCA',       'Integrated MCA',         'UG', 5, 10),
  (4, 'BCA',        'Bachelor of Computer App','UG', 3, 6);

-- 8.5 Branches
INSERT INTO branches (program_id, code, name, intake_capacity) VALUES
  (1, 'CSE',  'CSE — AI/ML Specialization', 60),
  (2, 'ITE',  'IT Engineering',             60),
  (3, 'IMCA', 'Integrated MCA',             60),
  (4, 'CS',   'Computer Studies',           60);

-- 8.6 Academic year + semesters
INSERT INTO academic_years (label, start_date, end_date, is_current) VALUES
  ('2024-2025', '2024-07-01', '2025-06-30', TRUE);

INSERT INTO semesters (academic_year_id, number, term, start_date, end_date) VALUES
  (1, 1, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 2, 'EVEN', '2025-01-05', '2025-06-30'),
  (1, 3, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 4, 'EVEN', '2025-01-05', '2025-06-30'),
  (1, 5, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 6, 'EVEN', '2025-01-05', '2025-06-30'),
  (1, 7, 'ODD',  '2024-07-01', '2024-12-15'),
  (1, 8, 'EVEN', '2025-01-05', '2025-06-30');

-- 8.7 Subjects (course catalog)
INSERT INTO subjects (branch_id, semester_number, course_code, course_title, credits, course_type) VALUES
  (1, 2, 'CS201', 'Data Structures',         4.0, 'CORE'),
  (1, 4, 'CS401', 'Operating Systems',       4.0, 'CORE'),
  (1, 6, 'CS601', 'Machine Learning',        3.0, 'CORE'),
  (3, 6, 'IM601', 'Software Engineering',    3.0, 'CORE'),
  (2, 8, 'CS801', 'Deep Learning',           3.0, 'ELECTIVE'),
  (4, 4, 'CS402', 'Database Management Sys', 4.0, 'CORE');

-- 8.8 Faculty
INSERT INTO faculty (department_id, emp_code, full_name, designation, email) VALUES
  (1, 'F-101', 'Prof. K. Reddy',  'Associate Professor', 'k.reddy@bgsbu.edu.in'),
  (1, 'F-102', 'Prof. N. Verma',  'Assistant Professor', 'n.verma@bgsbu.edu.in'),
  (2, 'F-201', 'Prof. P. Singh',  'Associate Professor', 'p.singh@bgsbu.edu.in'),
  (3, 'F-301', 'Prof. R. Menon',  'Professor',           'r.menon@bgsbu.edu.in');

-- 8.9 Admin user (password: hash of 'admin123' — replace in prod)
INSERT INTO users (institution_id, department_id, full_name, email, password_hash, role_id) VALUES
  (1, NULL, 'System Administrator', 'admin@bgsbu.edu.in',
   '$2b$10$placeholder.hash.replace.in.production', 1),
  (1, 1,    'CSE HOD',               'hod.cse@bgsbu.edu.in',
   '$2b$10$placeholder.hash.replace.in.production', 2);

-- 8.10 Rooms
INSERT INTO rooms (institution_id, code, name, building, floor_no, rows_count, cols_count, capacity, room_type) VALUES
  (1, 'A-101', 'Hall A-101', 'Block A', 1, 6, 6, 36, 'HALL'),
  (1, 'A-102', 'Hall A-102', 'Block A', 1, 6, 6, 36, 'HALL'),
  (1, 'B-203', 'Lab B-203',  'Block B', 2, 5, 6, 30, 'LAB'),
  (1, 'C-301', 'Hall C-301', 'Block C', 3, 7, 8, 56, 'HALL');

-- 8.11 Flat exams (consumed by REST API)
INSERT INTO exams (external_id, exam_date, exam_time, course_title, course_code, semester, branch, program, total_students, roll_year) VALUES
  ('ex-1', '2025-05-12', '10:00 AM - 1:00 PM', 'Data Structures',   'CS201', 2, 'CSE',  'B.Tech AI/ML',         30, '2024'),
  ('ex-2', '2025-05-12', '10:00 AM - 1:00 PM', 'Operating Systems', 'CS401', 4, 'CSE',  'B.Tech AI/ML',         28, '2023'),
  ('ex-3', '2025-05-12', '10:00 AM - 1:00 PM', 'Machine Learning',  'CS601', 6, 'IMCA', 'Integrated MCA',       25, '2022'),
  ('ex-4', '2025-05-13', '2:00 PM - 5:00 PM',  'Deep Learning',     'CS801', 8, 'ITE',  'B.Tech Information Tech', 20, '2021');

-- 8.12 Sample exam_session (richer scheduling model)
INSERT INTO exam_sessions
  (academic_year_id, semester_id, exam_type, exam_date, start_time, end_time, time_label, status, created_by)
VALUES
  (1, 2, 'END_TERM', '2025-05-12', '10:00:00', '13:00:00', '10:00 AM - 1:00 PM', 'PUBLISHED', 1),
  (1, 4, 'END_TERM', '2025-05-12', '10:00:00', '13:00:00', '10:00 AM - 1:00 PM', 'PUBLISHED', 1),
  (1, 8, 'END_TERM', '2025-05-13', '14:00:00', '17:00:00', '2:00 PM - 5:00 PM',  'PUBLISHED', 1);

-- 8.13 Link subjects to those sessions
INSERT INTO exam_subjects (exam_session_id, subject_id, branch_id, semester_number, total_students, roll_year)
VALUES
  (1, 1, 1, 2, 30, '2024'),
  (2, 2, 1, 4, 28, '2023'),
  (3, 5, 2, 8, 20, '2021');


-- ---------------------------------------------------------------------
--  END OF SCHEMA
-- ---------------------------------------------------------------------
SELECT 'Seatify schema installed successfully' AS status;
