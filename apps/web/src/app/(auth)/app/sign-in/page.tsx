import type { Metadata } from "next";
import { Suspense } from "react";

import { CLAUDE_SIGN_IN } from "@repo/service/auth/auth";

import { skipWhenSignedIn } from "#/lib/auth-server.ts";
import { claudeFailureOf, opensOnClaude } from "#/lib/claude-sign-in.ts";
import { authPageReturn } from "#/lib/next-path.ts";

import { SignInForm } from "./sign-in-form.tsx";

export const metadata: Metadata = { title: "Sign in" };

const SignInEntry = async ({ searchParams }: Pick<PageProps<"/app/sign-in">, "searchParams">) => {
  const search = await searchParams;
  const back = authPageReturn(search);
  await skipWhenSignedIn(back);

  return (
    <SignInForm
      back={back}
      claude={CLAUDE_SIGN_IN}
      claudeFirst={opensOnClaude(search, CLAUDE_SIGN_IN)}
      claudeFailure={CLAUDE_SIGN_IN ? claudeFailureOf(search) : null}
    />
  );
};

const SignInPage = ({ searchParams }: PageProps<"/app/sign-in">) => (
  <Suspense fallback={null}>
    <SignInEntry searchParams={searchParams} />
  </Suspense>
);

export default SignInPage;
