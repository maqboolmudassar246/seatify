-- =====================================================================
--  Migration 001 — Initial schema (tables only, no data)
--  Apply with:  mysql -u root -p seatify < database/migrations/001_init.sql
--
--  This file is identical to sections 1-4 of database/schema.sql but
--  WITHOUT dropping the DB and WITHOUT seed data.
-- =====================================================================

SET sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';
SET FOREIGN_KEY_CHECKS = 0;

-- Reference tables
CREATE TABLE IF NOT EXISTS institutions (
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS departments (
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
  CONSTRAINT fk_dept_inst FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS programs (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  department_id   INT NOT NULL,
  code            VARCHAR(20)  NOT NULL,
  name            VARCHAR(120) NOT NULL,
  level           ENUM('UG','PG','DIPLOMA','PHD','OTHER') NOT NULL DEFAULT 'UG',
  duration_years  TINYINT      NOT NULL DEFAULT 4,
  total_semesters TINYINT      NOT NULL DEFAULT 8,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_prog_dept_code (department_id, code),
  CONSTRAINT fk_prog_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS branches (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  program_id      INT NOT NULL,
  code            VARCHAR(20)  NOT NULL,
  name            VARCHAR(120) NOT NULL,
  intake_capacity INT          DEFAULT 60,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_branch_prog_code (program_id, code),
  CONSTRAINT fk_branch_prog FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS academic_years (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  label           VARCHAR(20)  NOT NULL UNIQUE,
  start_date      DATE         NOT NULL,
  end_date        DATE         NOT NULL,
  is_current      BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  CHECK (end_date > start_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS semesters (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  academic_year_id  INT NOT NULL,
  number            TINYINT NOT NULL,
  term              ENUM('ODD','EVEN','SUMMER') NOT NULL,
  start_date        DATE NOT NULL,
  end_date          DATE NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_sem_year_num (academic_year_id, number),
  CONSTRAINT fk_sem_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
  CHECK (number BETWEEN 1 AND 10),
  CHECK (end_date > start_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS subjects (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  branch_id       INT          NOT NULL,
  semester_number TINYINT      NOT NULL,
  course_code     VARCHAR(20)  NOT NULL,
  course_title    VARCHAR(150) NOT NULL,
  credits         DECIMAL(3,1) DEFAULT 3.0,
  course_type     ENUM('CORE','ELECTIVE','LAB','PROJECT','AUDIT') DEFAULT 'CORE',
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_subj_branch_code (branch_id, course_code),
  CONSTRAINT fk_subj_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  CHECK (semester_number BETWEEN 1 AND 10)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(200) DEFAULT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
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

CREATE TABLE IF NOT EXISTS faculty (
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

-- Operational tables
CREATE TABLE IF NOT EXISTS students (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  roll_no         VARCHAR(40)  NOT NULL UNIQUE,
  enrollment_no   VARCHAR(40)  DEFAULT NULL UNIQUE,
  full_name       VARCHAR(120) DEFAULT NULL,
  email           VARCHAR(120) DEFAULT NULL,
  phone           VARCHAR(30)  DEFAULT NULL,
  gender          ENUM('M','F','O') DEFAULT NULL,
  dob             DATE DEFAULT NULL,
  branch_id       INT NOT NULL,
  program_id      INT NOT NULL,
  current_semester TINYINT NOT NULL,
  admission_year  SMALLINT NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_stu_branch  FOREIGN KEY (branch_id)  REFERENCES branches(id),
  CONSTRAINT fk_stu_program FOREIGN KEY (program_id) REFERENCES programs(id),
  INDEX idx_stu_branch_sem (branch_id, current_semester),
  INDEX idx_stu_admyear (admission_year)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS enrollments (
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

CREATE TABLE IF NOT EXISTS rooms (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  institution_id  INT NOT NULL,
  code            VARCHAR(40)  NOT NULL,
  name            VARCHAR(80)  NOT NULL,
  building        VARCHAR(60)  DEFAULT NULL,
  floor_no        TINYINT      DEFAULT 0,
  rows_count      INT          NOT NULL,
  cols_count      INT          NOT NULL,
  capacity        INT          NOT NULL,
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

CREATE TABLE IF NOT EXISTS seat_layouts (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  room_id     INT NOT NULL,
  seat_row    INT NOT NULL,
  seat_col    INT NOT NULL,
  is_blocked  BOOLEAN NOT NULL DEFAULT FALSE,
  notes       VARCHAR(120) DEFAULT NULL,
  UNIQUE KEY uk_layout_seat (room_id, seat_row, seat_col),
  CONSTRAINT fk_layout_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exam_sessions (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  academic_year_id INT NOT NULL,
  semester_id     INT DEFAULT NULL,
  exam_type       ENUM('MID_TERM','END_TERM','SUPPLEMENTARY','QUIZ','PRACTICAL','OTHER')
                  NOT NULL DEFAULT 'END_TERM',
  exam_date       DATE         NOT NULL,
  start_time      TIME         NOT NULL,
  end_time        TIME         NOT NULL,
  time_label      VARCHAR(40)  NOT NULL,
  status          ENUM('DRAFT','PUBLISHED','LOCKED','COMPLETED','CANCELLED')
                  NOT NULL DEFAULT 'DRAFT',
  notes           VARCHAR(255) DEFAULT NULL,
  created_by      INT DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_session_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id),
  CONSTRAINT fk_session_sem  FOREIGN KEY (semester_id)      REFERENCES semesters(id) ON DELETE SET NULL,
  CONSTRAINT fk_session_user FOREIGN KEY (created_by)       REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_session_date (exam_date),
  CHECK (end_time > start_time)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exam_subjects (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  exam_session_id INT NOT NULL,
  subject_id      INT NOT NULL,
  branch_id       INT NOT NULL,
  semester_number TINYINT NOT NULL,
  total_students  INT NOT NULL DEFAULT 0,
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

CREATE TABLE IF NOT EXISTS exams (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  external_id     VARCHAR(40)  DEFAULT NULL UNIQUE,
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS seating_plans (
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

CREATE TABLE IF NOT EXISTS seating_allocations (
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

CREATE TABLE IF NOT EXISTS seating (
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

CREATE TABLE IF NOT EXISTS invigilators (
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

CREATE TABLE IF NOT EXISTS audit_log (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT DEFAULT NULL,
  action          VARCHAR(60)  NOT NULL,
  entity_type     VARCHAR(40)  NOT NULL,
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

SET FOREIGN_KEY_CHECKS = 1;
