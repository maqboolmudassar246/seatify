import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ClipboardList, CalendarDays, Settings, FileDown, Users, Building2, AlertTriangle, Sparkles, ArrowRight } from "lucide-react";
import { useSeatify } from "@/store/useSeatify";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageWrapper, Section } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { exams, rooms, lastAllocation } = useSeatify();
  const totalStudents = exams.reduce((s, e) => s + e.totalStudents, 0);
  const totalCapacity = rooms.reduce((s, r) => s + r.capacity, 0);
  const semesters = new Set(exams.map((e) => e.semester));

  const stats = [
    { label: "Exams Scheduled", value: exams.length, icon: ClipboardList, color: "from-blue-500 to-blue-600", lightBg: "from-blue-100 to-blue-50" },
    { label: "Total Students", value: totalStudents, icon: Users, color: "from-amber-500 to-orange-600", lightBg: "from-amber-100 to-orange-50" },
    { label: "Rooms Available", value: rooms.length, icon: Building2, color: "from-emerald-500 to-teal-600", lightBg: "from-emerald-100 to-teal-50" },
    { label: "Total Capacity", value: totalCapacity, icon: Sparkles, color: "from-violet-500 to-purple-600", lightBg: "from-violet-100 to-purple-50" },
  ];

  const quickLinks = [
    { to: "/exams", title: "Add Exam", desc: "HOD input panel — date, time, course, students.", icon: ClipboardList, accent: "from-blue-500 to-blue-600" },
    { to: "/seating", title: "Allocate Seats", desc: "Run smart allocation with constraints.", icon: Settings, accent: "from-purple-500 to-pink-600" },
    { to: "/datesheet", title: "View Datesheet", desc: "Sorted, conflict-checked schedule.", icon: CalendarDays, accent: "from-cyan-500 to-blue-600" },
    { to: "/export", title: "Export PDFs", desc: "Professional A4 seating + datesheet.", icon: FileDown, accent: "from-green-500 to-emerald-600" },
  ];

  return (
    <PageWrapper>
      {/* Premium Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-0">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-amber-200/30 dark:from-amber-900/20 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-tl from-orange-200/20 dark:from-orange-900/15 to-transparent rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200/50 dark:border-amber-700/50 text-sm font-semibold text-amber-700 dark:text-amber-300 mb-6">
              <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 animate-pulse" />
              Smart Examination Suite
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight text-slate-900 dark:text-slate-100">
              Intelligent exam seating<br />
              <span className="bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 bg-clip-text text-transparent">made simple.</span>
            </h1>
            
            <p className="mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              Seatify generates conflict-free seat allocations and professional datasheets in seconds. No same-semester students seated together, ever.
            </p>
            
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold shadow-lg">
                <Link to="/exams" className="flex items-center gap-2">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold">
                <Link to="/seating">Try Allocation</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <Section className="pt-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className={`group relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br ${stat.lightBg} dark:from-slate-800/50 dark:to-slate-900/50 border border-slate-200/50 dark:border-slate-700/50 hover:shadow-lg hover:border-slate-300/50 dark:hover:border-slate-600/50 transition-all duration-300`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/50 dark:from-slate-700/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="relative">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} text-white grid place-items-center mb-4 shadow-lg`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="text-3xl sm:text-4xl font-display font-bold text-slate-900 dark:text-slate-100">{stat.value}</div>
                  <div className="text-sm text-slate-600 dark:text-slate-300 mt-2 font-medium">{stat.label}</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </Section>

      {/* Capacity Warning */}
      {totalStudents > totalCapacity && (
        <Section className="pt-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="rounded-xl border-l-4 border-red-500 bg-red-50 dark:bg-red-900/20 p-5 flex gap-4"
          >
            <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-red-900 dark:text-red-200">Capacity shortfall detected.</strong>
              <p className="text-red-700 dark:text-red-300 mt-1">You have {totalStudents} students but only {totalCapacity} seats available. Add more rooms or reduce exam load.</p>
            </div>
          </motion.div>
        </Section>
      )}

      {/* Quick Actions */}
      <Section className="pt-12">
        <div className="mb-8">
          <h2 className="font-display text-2xl font-bold text-slate-900">Quick Actions</h2>
          <p className="text-slate-600 mt-2">Get started with these essential tools</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {quickLinks.map((link, i) => {
            const LinkIcon = link.icon;
            return (
              <motion.div
                key={link.to}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                whileHover={{ y: -4 }}
              >
                <Link
                  to={link.to}
                  className="group relative overflow-hidden rounded-2xl p-6 bg-white dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50 hover:border-slate-300/75 dark:hover:border-slate-600/75 hover:shadow-xl transition-all duration-300 block"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${link.accent} opacity-0 group-hover:opacity-5 transition-opacity`} />

                  <div className="relative flex items-start gap-4">
                    <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${link.accent} text-white grid place-items-center shadow-lg group-hover:scale-110 transition-transform`}>
                      <LinkIcon className="w-6 h-6" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100 group-hover:text-slate-950 dark:group-hover:text-slate-50">{link.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{link.desc}</p>
                    </div>

                    <ArrowRight className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-1 transition-all mt-0.5" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </Section>

      {/* Last Allocation */}
      {lastAllocation && (
        <Section className="pt-12">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Recent Allocation</h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-slate-200/50 dark:border-slate-700/50 bg-gradient-to-br from-slate-50 to-white dark:from-slate-800/50 dark:to-slate-900/50 p-6 hover:shadow-lg transition-shadow"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              <div>
                <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">Date</div>
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">{lastAllocation.examMeta.date}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">Time</div>
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">{lastAllocation.examMeta.time}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">Rooms</div>
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">{lastAllocation.rooms.length}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">Conflicts</div>
                <div className={`text-lg font-bold mt-1 ${lastAllocation.conflicts ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}>
                  {lastAllocation.conflicts}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">Semesters</div>
                <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">{[...new Set(lastAllocation.examMeta.semesters)].join(", ")}</div>
              </div>
            </div>
          </motion.div>
        </Section>
      )}

      {/* Footer Info */}
      <Section className="pt-12 pb-12">
        <div className="text-center text-sm text-slate-500">
          <p>Active semesters: <strong className="text-slate-700">{[...semesters].sort().join(", ") || "—"}</strong></p>
        </div>
      </Section>
    </PageWrapper>
  );
}
