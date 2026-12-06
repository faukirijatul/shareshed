import { Suspense } from "react";

import { AuthActions, AuthHeader } from "@/components/auth-controls";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 p-8">
      <div className="flex w-full items-center justify-between">
        <span className="text-muted text-sm font-medium">ShareShed</span>
        <Suspense fallback={null}>
          <AuthHeader />
        </Suspense>
      </div>

      <h1 className="text-4xl font-bold tracking-tight">ShareShed</h1>
      <p className="text-muted text-lg">
        Borrow what you need. Lend what you don&apos;t.
      </p>

      <Suspense fallback={null}>
        <AuthActions />
      </Suspense>
    </main>
  );
}
