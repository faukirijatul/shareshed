import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";

const buttonClass =
  "rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground";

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
          <button type="button" className={buttonClass}>
            Sign in to lend or borrow
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <Link href="/dashboard" className={buttonClass}>
          Go to dashboard
        </Link>
      </Show>
    </>
  );
}
