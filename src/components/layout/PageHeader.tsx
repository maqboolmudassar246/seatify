import { motion } from "framer-motion";
import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  badge?: string;
}

export const PageHeader = ({ title, subtitle, icon, actions, badge }: PageHeaderProps) => (
  <motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    className="relative border-b border-slate-200/50 dark:border-slate-700/50 bg-gradient-to-br from-white via-slate-50 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-800 backdrop-blur-xl"
  >
    {/* Decorative gradient blur */}
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-amber-200/10 dark:from-amber-900/5 to-orange-200/5 dark:to-orange-900/5 rounded-full blur-3xl" />
      <div className="absolute -bottom-20 -left-40 w-60 h-60 bg-gradient-to-tr from-slate-200/10 dark:from-slate-800/5 to-slate-100/5 dark:to-slate-700/5 rounded-full blur-3xl" />
    </div>

    <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          {icon && (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="hidden sm:grid w-14 h-14 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/50 dark:to-orange-900/50 shadow-lg place-items-center text-amber-700 dark:text-amber-300 shrink-0 border border-amber-200/50 dark:border-amber-700/50"
            >
              {icon}
            </motion.div>
          )}
          
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                {title}
              </h1>
              {badge && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", bounce: 0.5 }}
                  className="inline-flex items-center px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-amber-100 to-orange-100 dark:from-amber-900/50 dark:to-orange-900/50 text-amber-700 dark:text-amber-300 border border-amber-200/50 dark:border-amber-700/50 whitespace-nowrap"
                >
                  {badge}
                </motion.span>
              )}
            </div>
            
            {subtitle && (
              <motion.p 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.4 }}
                className="text-slate-600 dark:text-slate-300 mt-2 text-sm sm:text-base leading-relaxed max-w-2xl"
              >
                {subtitle}
              </motion.p>
            )}
          </div>
        </div>

        {actions && (
          <motion.div 
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="flex items-center gap-3 flex-wrap justify-end"
          >
            {actions}
          </motion.div>
        )}
      </div>
    </div>
  </motion.div>
);
