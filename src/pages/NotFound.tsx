import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted dark:bg-slate-800">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold dark:text-slate-100">404</h1>
        <p className="mb-4 text-xl text-muted-foreground dark:text-slate-300">Oops! Page not found</p>
        <a href="/" className="text-primary dark:text-amber-400 underline hover:text-primary/90 dark:hover:text-amber-300">
          Return to Home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
