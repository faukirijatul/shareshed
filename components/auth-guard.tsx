import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Server-side gate for the authenticated area. Must be rendered inside a
 * <Suspense> boundary because it reads the session at request time.
 */
export async function AuthGuard({ children }: { children: ReactNode }) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return <>{children}</>;
}
