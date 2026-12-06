import { Suspense } from "react";
import type { ReactNode } from "react";

import { AuthGuard } from "@/components/auth-guard";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="text-muted p-8">Loading…</p>}>
      <AuthGuard>{children}</AuthGuard>
    </Suspense>
  );
}
