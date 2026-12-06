import type { AuthConfig } from "convex/server";

import { env } from "./_generated/server";

// Validates Clerk session tokens. The domain is the Clerk Frontend API URL and
// the applicationID matches the `aud` claim of the "convex" JWT template.
export default {
  providers: [
    {
      domain: env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
