export function ProgressBarLoader({
  label,
  value,
  max = 100,
  className = '',
  compact = false,
}: {
  label?: string;
  value?: number;
  max?: number;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={`w-full flex flex-col gap-2 ${className}`} role="status" aria-live="polite">
      {label && (
        <div className="flex items-center justify-between gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>{label}</span>
          {typeof value === 'number' && (
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {Math.round((value / max) * 100)}%
            </span>
          )}
        </div>
      )}
      <progress
        className={`progress progress-primary w-full ${compact ? 'h-1.5' : 'h-2'} bg-slate-200/70 dark:bg-white/10`}
        {...(typeof value === 'number' ? { value, max } : {})}
      />
    </div>
  );
}
