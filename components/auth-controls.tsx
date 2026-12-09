import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

const ctaClass = buttonClass({ variant: "primary", size: "md" });

/**
 * Session-dependent UI. Each export must be rendered inside a <Suspense>
 * boundary because <Show> reads the session at request time.
 */
export function AuthHeader() {
  return (
    <Show when="signed-in">
      <UserButton />
    </Show>
  );
}

export function AuthActions() {
  return (
    <>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className={ctaClass}>
            Sign in to lend or borrow
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <Link href="/dashboard" className={ctaClass}>
          Go to dashboard
        </Link>
      </Show>
    </>
  );
}
