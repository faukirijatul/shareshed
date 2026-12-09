import type { ReactNode } from "react";

import { cx } from "./styles";

type ToastTone = "success" | "error" | "info";

const tones: Record<ToastTone, string> = {
  success: "bg-success-tint border-success/30 text-success",
  error: "bg-danger-tint border-danger/30 text-danger",
  info: "bg-muted-tint border-border text-muted",
};

/**
 * Inline feedback for mutations (DESIGN_SYSTEM §5 Toast). Errors are announced
 * politely-but-immediately with `role="alert"`; everything else uses `status`.
 */
export function Toast({
  tone = "info",
  className,
  children,
}: {
  tone?: ToastTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-lg border px-3 py-2 text-sm",
        tones[tone],
        className,
      )}
    >
      {children}
    </p>
  );
}
