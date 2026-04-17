import { NavLink, useLocation } from "react-router-dom";
import { LayoutGrid, ClipboardList, CalendarDays, FileDown, Settings, Menu, X, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/exams", label: "Exams", icon: ClipboardList },
  { to: "/seating", label: "Seating", icon: Settings },
  { to: "/datesheet", label: "Datesheet", icon: CalendarDays },
  { to: "/export", label: "Export", icon: FileDown },
];

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  // Close sidebar when route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Prevent body scroll when sidebar is open
  useEffect(() => {
    if (open) {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "auto";
      document.body.style.overflow = "auto";
    }
    return () => {
      document.documentElement.style.overflow = "auto";
      document.body.style.overflow = "auto";
    };
  }, [open]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  return (
    <>
      {/* Desktop Navbar (lg and above) */}
      <nav className="sticky top-0 z-40 hidden lg:block w-full bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-slate-200/40 dark:border-slate-700/40 shadow-lg shadow-slate-900/5">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-12 h-16">
            {/* Logo */}
            <NavLink to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity group flex-shrink-0">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity" />
                <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 grid place-items-center shadow-xl">
                  <Zap className="w-6 h-6 text-white fill-white" />
                </div>
              </div>
              
              <div>
                <div className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">Seatify</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-medium">Exam Suite</div>
              </div>
            </NavLink>

            {/* Desktop Nav */}
            <div className="flex items-center gap-0.5">
              {nav.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "relative flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-300 group overflow-hidden",
                      isActive ? "text-amber-700 dark:text-amber-400" : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.div
                          layoutId="active-nav-bg"
                          className="absolute inset-0 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg border border-amber-200/50 dark:border-amber-700/50 -z-10"
                          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                        />
                      )}
                      
                      <Icon className={cn(
                        "w-4.5 h-4.5 transition-all duration-300",
                        isActive ? "text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200"
                      )} />
                      
                      <span>{label}</span>

                      {isActive && (
                        <motion.div
                          layoutId="active-nav-line"
                          className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-t-lg"
                          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>

            {/* Theme Toggle */}
            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* Mobile/Tablet Navbar */}
      <nav className="fixed inset-x-0 top-0 z-50 w-full border-b border-slate-200/40 bg-white/88 shadow-lg backdrop-blur-xl dark:border-slate-700/40 dark:bg-slate-900/88 lg:hidden">
        <div className="px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <NavLink to="/" onClick={() => setOpen(false)} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg blur-md opacity-75" />
              <div className="relative w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 grid place-items-center shadow-lg">
                <Zap className="w-5 h-5 text-white fill-white" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">Seatify</span>
              <span className="text-[8px] uppercase tracking-widest text-slate-500 dark:text-slate-400">Suite</span>
            </div>
          </NavLink>

          {/* Menu Toggle Button */}
          <button
            onClick={() => setOpen((current) => !current)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="mobile-nav-sidebar"
          >
            <motion.div
              animate={{ rotate: open ? 90 : 0 }}
              transition={{ duration: 0.3, type: "spring", stiffness: 200, damping: 20 }}
            >
              {open ? (
                <X className="w-6 h-6 text-slate-900 dark:text-slate-100" />
              ) : (
                <Menu className="w-6 h-6 text-slate-900 dark:text-slate-100" />
              )}
            </motion.div>
          </button>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="right"
            className="lg:hidden w-[min(22rem,calc(100vw-1rem))] border-l border-slate-200/60 bg-white/95 p-0 pt-14 shadow-2xl backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-900/95"
          >
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>

            <div id="mobile-nav-sidebar" className="flex h-full flex-col">
              <div className="px-4 pb-4">
                <div className="mb-4 rounded-2xl border border-amber-200/50 bg-gradient-to-br from-amber-50 to-orange-50 p-4 shadow-sm dark:border-amber-700/40 dark:from-amber-900/20 dark:to-orange-900/10">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 blur-md opacity-70" />
                      <div className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 shadow-lg">
                        <Zap className="h-5 w-5 fill-white text-white" />
                      </div>
                    </div>
                    <div>
                      <div className="font-display text-base font-bold text-slate-900 dark:text-slate-100">Seatify</div>
                      <div className="text-[10px] font-medium uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">
                        Exam Suite
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {nav.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "relative flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200",
                          isActive
                            ? "border border-amber-200/60 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 shadow-md dark:border-amber-700/50 dark:from-amber-900/30 dark:to-orange-900/30 dark:text-amber-400"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={cn(
                              "h-5 w-5 transition-all duration-200",
                              isActive ? "scale-110 text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"
                            )}
                          />
                          <span className="flex-1">{label}</span>
                          {isActive && (
                            <motion.div
                              className="h-2 w-2 rounded-full bg-amber-500"
                              animate={{ scale: [1, 1.18, 1] }}
                              transition={{ repeat: Infinity, duration: 1.8 }}
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>

              <div className="mt-auto border-t border-slate-200/60 px-4 py-4 dark:border-slate-700/60">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/80">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Theme</span>
                  <ThemeToggle />
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </>
  );
};
