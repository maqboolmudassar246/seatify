import { motion } from "framer-motion";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageWrapperProps {
  children: ReactNode;
  className?: string;
  fullWidth?: boolean;
}

export const PageWrapper = ({ children, className, fullWidth }: PageWrapperProps) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.4 }}
    className={cn(
      "relative",
      !fullWidth && "min-h-[calc(100vh-4rem)]"
    )}
  >
    {/* Animated background gradients */}
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-gradient-to-b from-amber-100/20 dark:from-amber-900/10 to-transparent rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-gradient-to-b from-orange-100/20 dark:from-orange-900/10 to-transparent rounded-full blur-3xl" />
    </div>

    <div className={cn("relative", className)}>
      {children}
    </div>
  </motion.div>
);

interface SectionProps {
  children: ReactNode;
  className?: string;
  container?: boolean;
}

export const Section = ({ children, className, container = true }: SectionProps) => (
  <section className={cn(
    container && "container mx-auto px-4 sm:px-6 lg:px-8",
    "py-8 sm:py-12",
    className
  )}>
    {children}
  </section>
);
