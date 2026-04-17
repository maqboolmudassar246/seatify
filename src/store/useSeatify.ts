import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AllocationResult, ExamEntry, Room } from "@/types/domain";

interface SeatifyState {
  exams: ExamEntry[];
  rooms: Room[];
  lastAllocation: AllocationResult | null;

  addExam: (e: ExamEntry) => void;
  updateExam: (id: string, patch: Partial<ExamEntry>) => void;
  removeExam: (id: string) => void;
  clearExams: () => void;

  addRoom: (r: Room) => void;
  updateRoom: (id: string, patch: Partial<Room>) => void;
  removeRoom: (id: string) => void;

  setAllocation: (a: AllocationResult | null) => void;
}

const sampleExams: ExamEntry[] = [
  {
    id: "ex-1",
    date: "2025-05-12",
    time: "10:00 AM - 1:00 PM",
    semester: 2,
    program: "AI/ML",
    branch: "CSE",
    courseTitle: "Data Structures",
    courseCode: "CS201",
    totalStudents: 30,
    rollFormat: { branch: "CSE", year: "2024", padding: 2, separator: "-" },
  },
  {
    id: "ex-2",
    date: "2025-05-12",
    time: "10:00 AM - 1:00 PM",
    semester: 4,
    program: "AI/ML",
    branch: "CSE",
    courseTitle: "Operating Systems",
    courseCode: "CS401",
    totalStudents: 28,
    rollFormat: { branch: "CSE", year: "2023", padding: 2, separator: "-" },
  },
  {
    id: "ex-3",
    date: "2025-05-12",
    time: "10:00 AM - 1:00 PM",
    semester: 6,
    program: "AI/ML",
    branch: "IMCA",
    courseTitle: "Machine Learning",
    courseCode: "CS601",
    totalStudents: 25,
    rollFormat: { branch: "IMCA", year: "2022", padding: 2, separator: "-" },
  },
  {
    id: "ex-4",
    date: "2025-05-13",
    time: "2:00 PM - 5:00 PM",
    semester: 8,
    program: "AI/ML",
    branch: "ITE",
    courseTitle: "Deep Learning",
    courseCode: "CS801",
    totalStudents: 20,
    rollFormat: { branch: "ITE", year: "2021", padding: 2, separator: "-" },
  },
];

const sampleRooms: Room[] = [
  { id: "rm-1", name: "Hall A-101", rows: 6, cols: 6, capacity: 36 },
  { id: "rm-2", name: "Hall A-102", rows: 6, cols: 6, capacity: 36 },
  { id: "rm-3", name: "Lab B-203", rows: 5, cols: 6, capacity: 30 },
];

export const useSeatify = create<SeatifyState>()(
  persist(
    (set) => ({
      exams: sampleExams,
      rooms: sampleRooms,
      lastAllocation: null,

      addExam: (e) => set((s) => ({ exams: [...s.exams, e] })),
      updateExam: (id, patch) =>
        set((s) => ({ exams: s.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      removeExam: (id) => set((s) => ({ exams: s.exams.filter((e) => e.id !== id) })),
      clearExams: () => set({ exams: [] }),

      addRoom: (r) => set((s) => ({ rooms: [...s.rooms, r] })),
      updateRoom: (id, patch) =>
        set((s) => ({ rooms: s.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      removeRoom: (id) => set((s) => ({ rooms: s.rooms.filter((r) => r.id !== id) })),

      setAllocation: (a) => set({ lastAllocation: a }),
    }),
    {
      name: "seatify-store",
      partialize: (s) => ({ exams: s.exams, rooms: s.rooms }),
    },
  ),
);
