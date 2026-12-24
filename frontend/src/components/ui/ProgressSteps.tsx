export interface ProgressStepsProps {
  currentStep: number;
  totalSteps: number;
  inverted?: boolean;
  label?: string;
}

export function ProgressSteps({
  currentStep,
  totalSteps,
  inverted = false,
  label,
}: ProgressStepsProps) {
  const safeTotal = Math.max(1, totalSteps);
  const clamped = Math.min(Math.max(0, currentStep), safeTotal);

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className={inverted ? 'text-white/80' : 'text-[var(--muted)]'}>{label}</span>
          <span
            className={`font-semibold tabular-nums ${inverted ? 'text-white' : 'text-[var(--text)]'}`}
          >
            {clamped}/{safeTotal}
          </span>
        </div>
      )}
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${safeTotal}, minmax(0, 1fr))` }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeTotal}
        aria-valuenow={clamped}
      >
        {Array.from({ length: safeTotal }).map((_, idx) => {
          const filled = idx < clamped;
          return (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                inverted
                  ? filled
                    ? 'bg-white'
                    : 'bg-white/25'
                  : filled
                    ? 'bg-[var(--brand-teal)]'
                    : 'bg-[var(--surface-subtle)] border border-[var(--border)]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
