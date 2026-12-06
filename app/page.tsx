import { Suspense } from "react";

import { AuthActions, AuthHeader } from "@/components/auth-controls";
import { AvailableTools } from "@/components/available-tools";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 p-8 pt-16">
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

      <section className="w-full">
        <h2 className="mb-3 text-lg font-semibold">Available tools</h2>
        <Suspense fallback={<p className="text-muted">Loading tools…</p>}>
          <AvailableTools />
        </Suspense>
      </section>
    </main>
  );
}
