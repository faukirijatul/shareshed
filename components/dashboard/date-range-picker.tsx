import { Field, inputClass } from "@/components/ui/field";
import { cx } from "@/components/ui/styles";

/**
 * DateRangePicker (DESIGN_SYSTEM.md §5): a labelled start/end pair that blocks
 * past dates. The server validates the same rules in convex/requests.ts, so this
 * is convenience rather than the only gate.
 */

/** Today's calendar date in the user's timezone, as `YYYY-MM-DD`. */
export function todayIso(now: Date = new Date()): string {
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

type DateRangePickerProps = {
  start: string;
  end: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  min?: string;
  disabled?: boolean;
  error?: string;
  className?: string;
};

export function DateRangePicker({
  start,
  end,
  onStartChange,
  onEndChange,
  min = todayIso(),
  disabled,
  error,
  className,
}: DateRangePickerProps) {
  return (
    <div className={cx("flex flex-wrap items-end gap-2", className)}>
      <Field label="Start date" error={error} className="min-w-36 flex-1">
        {(control) => (
          <input
            {...control}
            type="date"
            value={start}
            min={min}
            required
            disabled={disabled}
            onChange={(event) => onStartChange(event.target.value)}
            className={inputClass}
          />
        )}
      </Field>
      <Field label="End date" className="min-w-36 flex-1">
        {(control) => (
          <input
            {...control}
            type="date"
            value={end}
            min={start || min}
            required
            disabled={disabled}
            onChange={(event) => onEndChange(event.target.value)}
            className={inputClass}
          />
        )}
      </Field>
    </div>
  );
}
