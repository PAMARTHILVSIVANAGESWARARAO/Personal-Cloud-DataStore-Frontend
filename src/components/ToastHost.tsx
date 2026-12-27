import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { dismissToast } from '../store/uiSlice.ts';
import type { ToastItem } from '../types/cloud.ts';

function ToastRow({ toast }: { toast: ToastItem }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(dismissToast(toast.id));
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [dispatch, toast.id]);

  const styles: Record<ToastItem['kind'], string> = {
    success: 'bg-slate-900 text-white border-slate-800',
    error: 'bg-red-600 text-white border-red-700',
    warning: 'bg-amber-600 text-white border-amber-700',
    info: 'bg-slate-800 text-white border-slate-700',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      role="status"
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg max-w-sm ${styles[toast.kind]}`}
    >
      {toast.kind === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />}
      {toast.kind === 'error' && <AlertCircle className="w-4 h-4 shrink-0 text-red-100" />}
      {(toast.kind === 'info' || toast.kind === 'warning') && (
        <Info className="w-4 h-4 shrink-0 text-blue-200" />
      )}
      <span className="text-sm font-medium leading-snug flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss notification"
        className="p-1 rounded-md opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

export function ToastHost() {
  const toasts = useAppSelector((state) => state.ui.toasts);
  return (
    <div
      className="toast toast-bottom toast-end z-50 p-4 gap-2 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastRow toast={t} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
