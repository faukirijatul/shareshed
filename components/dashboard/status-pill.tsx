"use client";

/**
 * StatusPill — renders a tool or loan status using the DESIGN_SYSTEM.md
 * color tokens. Colors are mapped to Tailwind classes generated from the
 * CSS custom properties in app/globals.css (@theme inline).
 */
type StatusPillProps = {
  status: string;
  kind: "tool" | "loan" | "request";
  className?: string;
};

const toolStatusColor: Record<string, string> = {
  available: "success", // bg-success text-white
  reserved: "accent",   // bg-accent text-foreground
  on_loan: "muted",     // bg-muted text-white
};

const loanStatusColor: Record<string, string> = {
  scheduled: "accent",  // bg-accent text-foreground
  active: "muted",      // bg-muted text-white
  overdue: "danger",    // bg-danger text-white
  returned: "success",  // bg-success text-white
};

const requestStatusColor: Record<string, string> = {
  pending: "accent",   // bg-accent text-foreground
  approved: "success", // bg-success text-white
  declined: "danger",  // bg-danger text-white
  cancelled: "muted",  // bg-muted text-white
};

/** Light text works on dark fills (success, muted, danger). Dark text on light fills (accent). */
const lightText = new Set(["success", "muted", "danger"]);

export function StatusPill({
  status,
  kind,
  className,
}: StatusPillProps) {
  const colorMap =
    kind === "tool"
      ? toolStatusColor
      : kind === "request"
        ? requestStatusColor
        : loanStatusColor;
  const color = colorMap[status] ?? "muted";
  const isLight = lightText.has(color);

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${
        isLight
          ? `bg-${color} text-white border-${color}`
          : `bg-${color}/20 text-${color} border-${color}/40`
      } ${className ?? ""}`}
    >
      {status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
    </span>
  );
}
