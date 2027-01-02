---
name: practices-better-auth
description: This repo's better-auth conventions, each with the upstream page it follows: the auth instance and its plugins, the client, signing in and accounts, the connector's OAuth, rate limiting. Use before changing how better-auth is set up, a plugin of it, or code that calls the auth client.
---

# better-auth practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

In `packages/service/src/auth/auth.ts` unless an entry names another file.

- The Next route hands requests to the instance through `toNextJsHandler`. `apps/web/src/app/api/auth/[...all]/route.ts` · [Next.js integration](https://www.better-auth.com/docs/integrations/next)
- The instance is built on first use (`getAuth()`), not at module load, so importing server code never constructs it during a build. better-auth's docs are silent on lazy construction; the handler signature they document accepts it. [Next.js integration](https://www.better-auth.com/docs/integrations/next)
- Session types come from the instance's `$Infer`. [TypeScript](https://www.better-auth.com/docs/concepts/typescript)
- Everyone signs in and up through the email OTP plugin: eight digits, kept hashed, void after three wrong tries, and tried ten times a minute at most. Without an email service the code is in the site's logs, so a new site works before it can send. `email-code.ts`, `auth-route.ts` · [Email OTP](https://www.better-auth.com/docs/plugins/email-otp), [Rate limit](https://www.better-auth.com/docs/concepts/rate-limit), [Resend: send email](https://resend.com/docs/api-reference/emails/send-email)
- Scripts and tests make a code with the plugin's `createVerificationOTP`, which only server code can call, and then sign in through the same endpoint a person does. `print-code.ts`, `packages/service/src/test-support/auth-requests.test-utils.ts` · [Email OTP](https://www.better-auth.com/docs/plugins/email-otp)
- A new person picks a username once their code is known to be right, and it is their id. Their vault's database is made under that name before the account is, so nobody has one without the other. What would refuse a username is asked before the code is used up. `new-person.ts` · [Database hooks](https://www.better-auth.com/docs/concepts/database#database-hooks)
- A person deletes their own account through better-auth's `deleteUser`, within a day of signing in. Their vault's database is deleted before the account, and every table that names a user cascades from it. `auth.test.ts` · [Delete user](https://www.better-auth.com/docs/concepts/users-accounts#delete-user)
- The secret is no setting: it is derived from a random one the site's database keeps, so there is none to make up, lose or leak. `site-secret.ts` · [Options: secret](https://www.better-auth.com/docs/reference/options)
- The site is an OAuth server for its own `/mcp` through the OAuth provider plugin: authorization code with PKCE, clients that register themselves or name a metadata document, tokens bound to the `/mcp` resource. `oauth.ts`, `connector-token.ts` · [OAuth provider](https://www.better-auth.com/docs/plugins/oauth-provider), [MCP: authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization)
- The base URL is `BETTER_AUTH_URL` when set, else derived from the deployment. `packages/service/src/auth/app-url.ts` · [Options](https://www.better-auth.com/docs/reference/options)
- Rate limiting trusts only a client-IP header the platform sets on every request: `x-vercel-forwarded-for`, and only on Vercel. [Rate limit](https://www.better-auth.com/docs/concepts/rate-limit), [Vercel request headers](https://vercel.com/docs/headers/request-headers)
- The client throws on failure, set once where it is created, so TanStack Query sees each one. A thrown error's `message` is only the status code: `authFailureOf` (`apps/web/src/lib/auth-failure.ts`) reads the server's words. Lint rejects per-call `fetchOptions`. `apps/web/src/lib/auth-client.ts` · [Client: fetch options](https://www.better-auth.com/docs/concepts/client)
- A mutation that calls `authClient` sets `networkMode: "always"`, so offline it fails at once. By default TanStack Query holds it and sends it on reconnect, so a sign-out could happen after the person had moved on. Other writes keep the default. `apps/web/src/app/(dashboard)/_components/app-sidebar.tsx` · [Network mode](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode)
