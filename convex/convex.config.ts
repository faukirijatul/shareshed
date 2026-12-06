import { defineApp } from "convex/server";
import { v } from "convex/values";

// Declares the app environment variables so they are typed and deploys fail
// early when they are missing. See docs/ARCHITECTURE.md.
const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    // Comma-separated emails granted the admin role on first sign-in.
    ADMIN_EMAILS: v.optional(v.string()),
  },
});

export default app;
