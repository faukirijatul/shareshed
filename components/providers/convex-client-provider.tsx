"use client";

import { useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const client = convexUrl ? new ConvexReactClient(convexUrl) : null;

/**
 * Wires Convex to the Clerk session. Until `NEXT_PUBLIC_CONVEX_URL` is set
 * (after `npx convex dev`), it renders children without a Convex provider so
 * the app still builds and runs.
 */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!client) {
    return <>{children}</>;
  }

  return (
    <ConvexProviderWithClerk client={client} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}
