import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Settings, Building2, Plus, Trash2, Sparkles, AlertTriangle, CheckCircle2, FileDown } from "lucide-react";
import { useSeatify } from "@/store/useSeatify";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateAllRollNos } from "@/lib/rollNoGenerator";
import { allocateSeats } from "@/lib/seatAllocator";
import { exportSeatingPDF } from "@/lib/pdfExport";
import { toast } from "sonner";
import type { Room } from "@/types/domain";
import { cn } from "@/lib/utils";

const SEM_COLORS: Record<number, string> = {
  1: "bg-rose-100 border-rose-300 text-rose-900",
  2: "bg-sky-100 border-sky-300 text-sky-900",
  3: "bg-emerald-100 border-emerald-300 text-emerald-900",
  4: "bg-amber-100 border-amber-300 text-amber-900",
  5: "bg-violet-100 border-violet-300 text-violet-900",
  6: "bg-cyan-100 border-cyan-300 text-cyan-900",
  7: "bg-lime-100 border-lime-300 text-lime-900",
  8: "bg-fuchsia-100 border-fuchsia-300 text-fuchsia-900",
};

export default function SeatingPage() {
  const { exams, rooms, addRoom, removeRoom, lastAllocation, setAllocation } = useSeatify();
  const [selectedDate, setSelectedDate] = useState<string>(exams[0]?.date ?? "");
  const [selectedTime, setSelectedTime] = useState<string>(exams[0]?.time ?? "");
  const [newRoom, setNewRoom] = useState({ name: "", rows: 6, cols: 6 });

  const slotKey = `${selectedDate}|${selectedTime}`;
  const slotOptions = useMemo(() => {
    const set = new Map<string, { date: string; time: string }>();
    exams.forEach((e) => set.set(`${e.date}|${e.time}`, { date: e.date, time: e.time }));
    return Array.from(set.values());
  }, [exams]);

  const slotExams = useMemo(
    () => exams.filter((e) => e.date === selectedDate && e.time === selectedTime),
    [exams, selectedDate, selectedTime],
  );
  const slotStudents = useMemo(() => generateAllRollNos(slotExams), [slotExams]);

  const handleAddRoom = () => {
    if (!newRoom.name.trim()) return toast.error("Room name required");
    const r: Room = {
      id: `rm-${Date.now()}`,
      name: newRoom.name.trim(),
      rows: newRoom.rows,
      cols: newRoom.cols,
      capacity: newRoom.rows * newRoom.cols,
    };
    addRoom(r);
    setNewRoom({ name: "", rows: 6, cols: 6 });
    toast.success("Room added");
  };

  const handleAllocate = () => {
    if (!selectedDate || !selectedTime) return toast.error("Pick a date/time slot");
    if (slotExams.length === 0) return toast.error("No exams in this slot");
    if (rooms.length === 0) return toast.error("Add at least one room");
    const result = allocateSeats(slotStudents, rooms, {
      date: selectedDate,
      time: selectedTime,
      courseTitles: slotExams.map((e) => e.courseTitle),
      semesters: slotExams.map((e) => e.semester),
    });
    setAllocation(result);
    if (result.conflicts > 0) toast.warning(`Allocated with ${result.conflicts} adjacency conflicts`);
    else if (result.unallocated.length > 0) toast.warning(`${result.unallocated.length} students unallocated`);
    else toast.success("Perfect allocation — zero conflicts");
  };

  return (
    <>
      <PageHeader
        title="Seat Allocation"
        subtitle="Smart constraint-aware engine. Same-semester students never sit adjacent."
        icon={<Settings className="w-6 h-6" />}
        actions={
          lastAllocation && (
            <Button variant="outline" onClick={() => exportSeatingPDF(lastAllocation)}>
              <FileDown className="w-4 h-4 mr-2" /> Export PDF
            </Button>
          )
        }
      />

      <div className="container py-6 lg:py-8 space-y-6">
        {/* Slot picker + Run */}
        <div className="card-elevated p-5 grid sm:grid-cols-3 gap-4">
          <Field label="Exam date">
            <Select value={selectedDate} onValueChange={setSelectedDate}>
              <SelectTrigger><SelectValue placeholder="Select date" /></SelectTrigger>
              <SelectContent>
                {[...new Set(slotOptions.map((s) => s.date))].map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Time slot">
            <Select value={selectedTime} onValueChange={setSelectedTime}>
              <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
              <SelectContent>
                {[...new Set(slotOptions.filter((s) => s.date === selectedDate).map((s) => s.time))].map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="flex items-end">
            <Button onClick={handleAllocate} className="w-full bg-gradient-amber text-accent-foreground shadow-amber font-semibold" size="lg">
              <Sparkles className="w-4 h-4 mr-2" /> Allocate seats
            </Button>
          </div>
        </div>

        {/* Slot summary */}
        {slotExams.length > 0 && (
          <div className="card-elevated p-5">
            <div className="flex items-center gap-2 mb-3">
              <h3 className="font-display font-bold dark:text-slate-100">In this slot</h3>
              <span className="text-xs text-muted-foreground dark:text-slate-400">{slotStudents.length} students • {slotExams.length} exams</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {slotExams.map((e) => (
                <div key={e.id} className={cn("px-3 py-1.5 rounded-full text-xs font-medium border", SEM_COLORS[e.semester] ?? "bg-muted dark:bg-slate-700")}>
                  Sem {e.semester} · {e.courseCode} · {e.totalStudents}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Rooms */}
        <div className="card-elevated p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold flex items-center gap-2 dark:text-slate-100"><Building2 className="w-4 h-4" /> Rooms</h3>
            <span className="text-xs text-muted-foreground dark:text-slate-400">Total capacity: {rooms.reduce((s, r) => s + r.capacity, 0)}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-4">
            <Input placeholder="Room name (e.g. Hall C-301)" value={newRoom.name} onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })} />
            <Input type="number" min={1} max={20} placeholder="Rows" value={newRoom.rows} onChange={(e) => setNewRoom({ ...newRoom, rows: Number(e.target.value) })} />
            <Input type="number" min={1} max={20} placeholder="Cols" value={newRoom.cols} onChange={(e) => setNewRoom({ ...newRoom, cols: Number(e.target.value) })} />
            <Button onClick={handleAddRoom}><Plus className="w-4 h-4 mr-1" /> Add room</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {rooms.map((r) => (
              <div key={r.id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex items-center justify-between bg-card dark:bg-slate-800/50">
                <div>
                  <div className="font-semibold text-sm dark:text-slate-100">{r.name}</div>
                  <div className="text-xs text-muted-foreground dark:text-slate-400">{r.rows}×{r.cols} = {r.capacity} seats</div>
                </div>
                <Button size="icon" variant="ghost" onClick={() => removeRoom(r.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
              </div>
            ))}
          </div>
        </div>

        {/* Allocation result */}
        {lastAllocation && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className={cn("p-4 rounded-xl border flex items-start gap-3",
              lastAllocation.conflicts === 0 && lastAllocation.unallocated.length === 0
                ? "bg-success/10 dark:bg-success/5 border-success/30 dark:border-success/40"
                : "bg-accent/15 dark:bg-accent/10 border-accent/40 dark:border-accent/50")}>
              {lastAllocation.conflicts === 0 && lastAllocation.unallocated.length === 0
                ? <CheckCircle2 className="w-5 h-5 text-success dark:text-green-400 shrink-0 mt-0.5" />
                : <AlertTriangle className="w-5 h-5 text-accent dark:text-amber-400 shrink-0 mt-0.5" />}
              <div className="text-sm dark:text-slate-200">
                <strong>{lastAllocation.rooms.length}</strong> rooms •&nbsp;
                <strong>{lastAllocation.rooms.reduce((s, r) => s + r.assignedCount, 0)}</strong> seated •&nbsp;
                <strong className={lastAllocation.conflicts ? "text-destructive dark:text-red-400" : ""}>{lastAllocation.conflicts}</strong> conflicts •&nbsp;
                <strong>{lastAllocation.unallocated.length}</strong> unallocated
              </div>
            </div>

            {lastAllocation.rooms.map((ra) => (
              <RoomGrid key={ra.room.id} ra={ra} />
            ))}
          </motion.div>
        )}
      </div>
    </>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label className="text-xs font-medium text-muted-foreground dark:text-slate-400">{label}</Label>
    {children}
  </div>
);

function RoomGrid({ ra }: { ra: import("@/types/domain").RoomAllocation }) {
  return (
    <div className="card-elevated p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="font-display font-bold dark:text-slate-100">{ra.room.name}</h4>
        <span className="text-xs text-muted-foreground dark:text-slate-400">{ra.room.rows}×{ra.room.cols} • {ra.assignedCount}/{ra.room.capacity} assigned</span>
      </div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground dark:text-slate-400 text-center mb-2">Front of room</div>
      <div className="overflow-x-auto scrollbar-thin">
        <div className="inline-grid gap-1.5 min-w-full" style={{ gridTemplateColumns: `repeat(${ra.room.cols}, minmax(54px, 1fr))` }}>
          {ra.grid.flat().map((seat, i) => (
            <div
              key={i}
              className={cn("seat-cell px-1 py-1.5",
                seat.rollNo ? SEM_COLORS[seat.semester ?? 0] ?? "bg-muted" : "bg-muted/30 border-dashed text-muted-foreground")}
            >
              {seat.rollNo ? (
                <>
                  <span className="font-bold text-[10px] leading-tight truncate w-full text-center">{seat.rollNo}</span>
                  <span className="text-[9px] opacity-70">S{seat.semester}</span>
                </>
              ) : (
                <span className="text-[10px]">empty</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
