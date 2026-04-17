import { useState } from "react";
import { motion } from "framer-motion";
import { ClipboardList, Plus, Trash2, Pencil, Check, X } from "lucide-react";
import { z } from "zod";
import { useSeatify } from "@/store/useSeatify";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import type { ExamEntry } from "@/types/domain";

const BRANCHES = ["CSE", "IMCA", "ITE", "CS"] as const;
const PROGRAMS = ["AI/ML", "Data Science", "Cyber Security", "Software Engg.", "General"] as const;
const TIME_SLOTS = ["10:00 AM - 1:00 PM", "2:00 PM - 5:00 PM", "9:00 AM - 12:00 PM", "1:00 PM - 4:00 PM"] as const;

const formSchema = z.object({
  date: z.string().nonempty("Date required"),
  time: z.string().nonempty("Time required"),
  semester: z.coerce.number().int().min(1).max(10),
  program: z.string().min(2),
  branch: z.string().min(2),
  courseTitle: z.string().min(2).max(120),
  courseCode: z.string().min(2).max(20),
  totalStudents: z.coerce.number().int().min(1).max(500),
  rollPrefix: z.string().max(10).optional(),
  rollYear: z.string().regex(/^\d{2,4}$/, "YYYY"),
  rollPadding: z.coerce.number().int().min(1).max(4),
  rollSeparator: z.string().max(2),
});

interface FormState {
  date: string;
  time: string;
  semester: number;
  program: string;
  branch: string;
  courseTitle: string;
  courseCode: string;
  totalStudents: number;
  rollPrefix: string;
  rollYear: string;
  rollPadding: number;
  rollSeparator: string;
}

const defaultForm: FormState = {
  date: new Date().toISOString().slice(0, 10),
  time: TIME_SLOTS[0],
  semester: 2,
  program: PROGRAMS[0],
  branch: BRANCHES[0],
  courseTitle: "",
  courseCode: "",
  totalStudents: 30,
  rollPrefix: "",
  rollYear: "2024",
  rollPadding: 2,
  rollSeparator: "-",
};

export default function ExamsPage() {
  const { exams, addExam, removeExam, updateExam } = useSeatify();
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    const v = parsed.data;
    const entry: ExamEntry = {
      id: editingId ?? `ex-${Date.now()}`,
      date: v.date,
      time: v.time,
      semester: v.semester,
      program: v.program,
      branch: v.branch,
      courseTitle: v.courseTitle.trim(),
      courseCode: v.courseCode.trim().toUpperCase(),
      totalStudents: v.totalStudents,
      rollFormat: {
        prefix: v.rollPrefix?.trim() || undefined,
        branch: v.branch,
        year: v.rollYear,
        padding: v.rollPadding,
        separator: v.rollSeparator,
      },
    };
    if (editingId) {
      updateExam(editingId, entry);
      toast.success("Exam updated");
      setEditingId(null);
    } else {
      addExam(entry);
      toast.success(`Added ${entry.courseTitle}`);
    }
    setForm(defaultForm);
  };

  const startEdit = (e: ExamEntry) => {
    setEditingId(e.id);
    setForm({
      date: e.date,
      time: e.time,
      semester: e.semester,
      program: e.program,
      branch: e.branch,
      courseTitle: e.courseTitle,
      courseCode: e.courseCode,
      totalStudents: e.totalStudents,
      rollPrefix: e.rollFormat.prefix ?? "",
      rollYear: e.rollFormat.year,
      rollPadding: e.rollFormat.padding ?? 2,
      rollSeparator: e.rollFormat.separator ?? "-",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const previewRoll = (() => {
    const parts = [form.rollPrefix?.trim(), String(1).padStart(form.rollPadding, "0"), form.branch, form.rollYear].filter(Boolean);
    return parts.join(form.rollSeparator);
  })();

  return (
    <>
      <PageHeader
        title="HOD Input Panel"
        subtitle="Add an exam — Seatify auto-generates roll numbers and queues it for allocation."
        icon={<ClipboardList className="w-6 h-6" />}
      />

      <div className="container py-6 lg:py-8 grid lg:grid-cols-5 gap-6 lg:gap-8">
        {/* Form */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="card-elevated p-5 sm:p-6 lg:col-span-3 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">
              {editingId ? "Edit exam" : "New exam"}
            </h2>
            {editingId && (
              <Button type="button" variant="ghost" size="sm" onClick={() => { setEditingId(null); setForm(defaultForm); }}>
                <X className="w-4 h-4 mr-1" /> Cancel edit
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Exam Date">
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Exam Time">
              <Select value={form.time} onValueChange={(v) => setForm({ ...form, time: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TIME_SLOTS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Semester">
              <Select value={String(form.semester)} onValueChange={(v) => setForm({ ...form, semester: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{[1,2,3,4,5,6,7,8].map((n) => <SelectItem key={n} value={String(n)}>Semester {n}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Program">
              <Select value={form.program} onValueChange={(v) => setForm({ ...form, program: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PROGRAMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Branch">
              <Select value={form.branch} onValueChange={(v) => setForm({ ...form, branch: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{BRANCHES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Total Students">
              <Input type="number" min={1} max={500} value={form.totalStudents}
                onChange={(e) => setForm({ ...form, totalStudents: Number(e.target.value) })} />
            </Field>
            <Field label="Course Title">
              <Input value={form.courseTitle} placeholder="e.g. Operating Systems"
                onChange={(e) => setForm({ ...form, courseTitle: e.target.value })} />
            </Field>
            <Field label="Course Code">
              <Input value={form.courseCode} placeholder="e.g. CS401"
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })} />
            </Field>
          </div>

          <div className="border-t pt-5">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Roll No format</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
              <Field label="Prefix (opt.)">
                <Input value={form.rollPrefix} placeholder="" onChange={(e) => setForm({ ...form, rollPrefix: e.target.value })} />
              </Field>
              <Field label="Year">
                <Input value={form.rollYear} onChange={(e) => setForm({ ...form, rollYear: e.target.value })} />
              </Field>
              <Field label="Padding">
                <Input type="number" min={1} max={4} value={form.rollPadding}
                  onChange={(e) => setForm({ ...form, rollPadding: Number(e.target.value) })} />
              </Field>
              <Field label="Separator">
                <Input value={form.rollSeparator}
                  onChange={(e) => setForm({ ...form, rollSeparator: e.target.value })} />
              </Field>
            </div>
            <div className="mt-3 px-3 py-2 rounded-lg bg-muted/60 dark:bg-slate-700/60 text-xs text-slate-700 dark:text-slate-300">
              Preview: <span className="font-mono font-semibold text-foreground dark:text-slate-100">{previewRoll}</span> … {String(form.totalStudents).padStart(form.rollPadding, "0")}-{form.branch}-{form.rollYear}
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full sm:w-auto">
            {editingId ? <><Check className="w-4 h-4 mr-2" /> Update exam</> : <><Plus className="w-4 h-4 mr-2" /> Add exam</>}
          </Button>
        </motion.form>

        {/* List */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg dark:text-slate-100">Scheduled exams</h2>
            <span className="text-xs text-muted-foreground dark:text-slate-400">{exams.length} total</span>
          </div>
          {exams.length === 0 && (
            <div className="card-elevated p-6 text-center text-sm text-muted-foreground dark:text-slate-400">
              No exams yet. Add your first one.
            </div>
          )}
          <div className="space-y-3 max-h-[70vh] lg:max-h-none overflow-y-auto scrollbar-thin pr-1">
            {exams.map((e) => (
              <motion.div key={e.id} layout className="card-elevated p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-primary/10 dark:bg-primary/20 text-primary dark:text-amber-300 text-[10px] font-mono font-semibold">{e.courseCode}</span>
                      <span className="px-2 py-0.5 rounded-md bg-accent/15 dark:bg-accent/20 text-accent-foreground dark:text-amber-200 text-[10px] font-semibold">SEM {e.semester}</span>
                      <span className="px-2 py-0.5 rounded-md bg-muted dark:bg-slate-700 text-muted-foreground dark:text-slate-300 text-[10px]">{e.branch}</span>
                    </div>
                    <div className="font-semibold truncate dark:text-slate-100">{e.courseTitle}</div>
                    <div className="text-xs text-muted-foreground dark:text-slate-400 mt-1">
                      {e.date} • {e.time} • {e.totalStudents} students
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="icon" variant="ghost" onClick={() => startEdit(e)} aria-label="Edit"><Pencil className="w-4 h-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => { removeExam(e.id); toast.success("Removed"); }} aria-label="Delete">
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
    {children}
  </div>
);
