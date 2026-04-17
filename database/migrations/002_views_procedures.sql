-- =====================================================================
--  Migration 002 — Views, stored procedures, and functions
-- =====================================================================

CREATE OR REPLACE VIEW v_datesheet AS
SELECT
  e.id, e.exam_date, e.exam_time, e.semester, e.branch, e.program,
  e.course_code, e.course_title, e.total_students
FROM exams e
ORDER BY e.exam_date, e.exam_time, e.semester, e.branch;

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

CREATE OR REPLACE VIEW v_student_seat AS
SELECT
  s.roll_no, s.semester, s.branch, s.exam_date, s.exam_time,
  r.name AS room_name, s.seat_row, s.seat_col
FROM seating s
JOIN rooms r ON r.id = s.room_id;

DELIMITER $$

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

DROP PROCEDURE IF EXISTS sp_clear_seating_for_slot $$
CREATE PROCEDURE sp_clear_seating_for_slot(IN p_date DATE, IN p_time VARCHAR(40))
BEGIN
  DELETE FROM seating              WHERE exam_date = p_date AND exam_time = p_time;
  DELETE FROM seating_allocations  WHERE exam_date = p_date AND exam_time = p_time;
  DELETE FROM seating_plans        WHERE exam_date = p_date AND exam_time = p_time;
END $$

DELIMITER ;
