import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    ADMIN_EMAILS: v.optional(v.string()),
    SHARESHED_N8N_BASE_URL: v.optional(v.string()),
    SHARESHED_WEBHOOK_SECRET: v.optional(v.string()),
    SHARESHED_AWS_API_URL: v.optional(v.string()),
    SHARESHED_LAMBDA_SECRET: v.optional(v.string()),
  },
});

export default app;
