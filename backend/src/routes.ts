import { Router } from "express";
import { z } from "zod";
import { pool } from "./db";
import { generateRollNos } from "./services/rollNoService";
import { allocateSeats } from "./services/seatAllocator";
import { generateDatesheet } from "./services/datesheetService";
import { buildSeatingPDF, buildDatesheetPDF } from "./services/pdfService";
import type { ExamEntry, Room } from "./types/domain";

export const router = Router();

const rollFormatSchema = z.object({
  prefix: z.string().optional(),
  branch: z.string(),
  year: z.string(),
  padding: z.number().int().min(1).max(4).optional(),
  separator: z.string().max(2).optional(),
});

const examSchema = z.object({
  id: z.string().optional(),
  date: z.string(),
  time: z.string(),
  semester: z.number().int().min(1).max(10),
  program: z.string(),
  branch: z.string(),
  courseTitle: z.string(),
  courseCode: z.string(),
  totalStudents: z.number().int().min(1).max(500),
  rollFormat: rollFormatSchema,
});

const roomSchema = z.object({
  id: z.string(),
  name: z.string(),
  rows: z.number().int().min(1).max(30),
  cols: z.number().int().min(1).max(30),
  capacity: z.number().int().min(1),
});

/* ---------------- Roll numbers ---------------- */
router.post("/generate-rollnos", (req, res) => {
  const parse = examSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const exam = parse.data as ExamEntry;
  const students = generateRollNos(exam);
  res.json({ count: students.length, students });
});

/* ---------------- Allocate seats ---------------- */
const allocateSchema = z.object({
  exams: z.array(examSchema).min(1),
  rooms: z.array(roomSchema).min(1),
  examMeta: z.object({
    date: z.string(),
    time: z.string(),
    courseTitles: z.array(z.string()),
    semesters: z.array(z.number()),
  }),
  persist: z.boolean().optional(),
});

router.post("/allocate-seats", async (req, res) => {
  const parse = allocateSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const { exams, rooms, examMeta, persist } = parse.data;

  const students = exams.flatMap((e) => generateRollNos(e as ExamEntry));
  const result = allocateSeats(students, rooms as Room[], examMeta);

  if (persist) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        "DELETE FROM seating WHERE exam_date = ? AND exam_time = ?",
        [examMeta.date, examMeta.time],
      );
      for (const ra of result.rooms) {
        // Resolve room by name (frontend ids are local).
        const [rows] = await conn.query<any[]>("SELECT id FROM rooms WHERE name = ?", [ra.room.name]);
        let roomDbId = rows[0]?.id;
        if (!roomDbId) {
          const [ins] = await conn.query<any>(
            "INSERT INTO rooms (name, rows_count, cols_count, capacity) VALUES (?, ?, ?, ?)",
            [ra.room.name, ra.room.rows, ra.room.cols, ra.room.capacity],
          );
          roomDbId = ins.insertId;
        }
        for (let r = 0; r < ra.room.rows; r++) {
          for (let c = 0; c < ra.room.cols; c++) {
            const seat = ra.grid[r][c];
            if (!seat.rollNo) continue;
            await conn.query(
              `INSERT INTO seating (exam_date, exam_time, room_id, seat_row, seat_col, roll_no, semester, branch)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [examMeta.date, examMeta.time, roomDbId, r, c, seat.rollNo, seat.semester, seat.branch],
            );
          }
        }
      }
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      return res.status(500).json({ error: "DB persist failed", detail: String(e) });
    } finally {
      conn.release();
    }
  }

  res.json(result);
});

/* ---------------- Datesheet ---------------- */
router.post("/generate-datesheet", (req, res) => {
  const parse = z.object({ exams: z.array(examSchema).min(1) }).safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  res.json(generateDatesheet(parse.data.exams as ExamEntry[]));
});

/* ---------------- PDF Export ---------------- */
router.post("/export-pdf/seating", (req, res) => {
  const parse = allocateSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const { exams, rooms, examMeta } = parse.data;
  const students = exams.flatMap((e) => generateRollNos(e as ExamEntry));
  const result = allocateSeats(students, rooms as Room[], examMeta);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="seating-plan.pdf"');
  buildSeatingPDF(result).pipe(res);
});

router.post("/export-pdf/datesheet", (req, res) => {
  const parse = z.object({ exams: z.array(examSchema).min(1) }).safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const { rows } = generateDatesheet(parse.data.exams as ExamEntry[]);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="datesheet.pdf"');
  buildDatesheetPDF(rows).pipe(res);
});

/* ---------------- CRUD: rooms / exams (DB) ---------------- */
router.get("/rooms", async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM rooms ORDER BY name");
  res.json(rows);
});

router.post("/rooms", async (req, res) => {
  const schema = z.object({
    institution_id: z.number().int().default(1),
    code: z.string().min(1),
    name: z.string().min(1),
    building: z.string().optional(),
    floor_no: z.number().int().optional(),
    rows_count: z.number().int().min(1).max(30),
    cols_count: z.number().int().min(1).max(30),
    room_type: z.enum(["CLASSROOM", "HALL", "LAB", "AUDITORIUM"]).optional(),
  });
  const parse = schema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const v = parse.data;
  const [r] = await pool.query<any>(
    `INSERT INTO rooms (institution_id, code, name, building, floor_no, rows_count, cols_count, capacity, room_type)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [v.institution_id, v.code, v.name, v.building ?? null, v.floor_no ?? 0,
     v.rows_count, v.cols_count, v.rows_count * v.cols_count, v.room_type ?? "CLASSROOM"],
  );
  res.status(201).json({ id: r.insertId });
});

router.delete("/rooms/:id", async (req, res) => {
  await pool.query("DELETE FROM rooms WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
});

router.get("/exams", async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM exams ORDER BY exam_date, exam_time");
  res.json(rows);
});

router.post("/exams", async (req, res) => {
  const parse = examSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ error: parse.error.flatten() });
  const e = parse.data;
  const [r] = await pool.query<any>(
    `INSERT INTO exams (external_id, exam_date, exam_time, course_title, course_code,
                        semester, branch, program, total_students,
                        roll_prefix, roll_year, roll_padding, roll_separator)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [e.id ?? null, e.date, e.time, e.courseTitle, e.courseCode,
     e.semester, e.branch, e.program, e.totalStudents,
     e.rollFormat.prefix ?? null, e.rollFormat.year,
     e.rollFormat.padding ?? 2, e.rollFormat.separator ?? "-"],
  );
  res.status(201).json({ id: r.insertId });
});

router.delete("/exams/:id", async (req, res) => {
  await pool.query("DELETE FROM exams WHERE id = ? OR external_id = ?", [req.params.id, req.params.id]);
  res.json({ ok: true });
});

/* ---------------- Student seat lookup ---------------- */
router.get("/lookup/:rollNo", async (req, res) => {
  const [rows] = await pool.query(
    `SELECT s.roll_no, s.semester, s.branch, s.exam_date, s.exam_time,
            s.seat_row, s.seat_col, r.name AS room_name
     FROM seating s
     JOIN rooms r ON r.id = s.room_id
     WHERE s.roll_no = ?
     ORDER BY s.exam_date, s.exam_time`,
    [req.params.rollNo],
  );
  res.json(rows);
});

/* ---------------- Datesheet view (DB-backed) ---------------- */
router.get("/datesheet", async (_req, res) => {
  const [rows] = await pool.query("SELECT * FROM v_datesheet");
  res.json(rows);
});

router.get("/health", (_req, res) => res.json({ ok: true, service: "seatify-api" }));

