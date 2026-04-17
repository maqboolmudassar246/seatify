import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";

export const AppShell = () => {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 flex flex-col transition-colors duration-300">
      {/* Navigation Bar */}
      <Navbar />

      {/* Main Content */}
      <main key={pathname} className="flex-1 animate-fade-in pt-16 lg:pt-0">
        <Outlet />
      </main>
    </div>
  );
};
