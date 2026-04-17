-- =====================================================================
--  Migration 003 — Triggers (capacity computation + audit logging)
-- =====================================================================

DELIMITER $$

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
