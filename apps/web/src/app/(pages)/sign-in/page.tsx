import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { VAULT_PAGE_PATH } from "@repo/contract/paths";

import { getSession } from "#/lib/auth-server.ts";
import { oauthQueryOf } from "#/lib/oauth-query.ts";

import { SignInForm } from "./sign-in-form.tsx";

export const metadata: Metadata = { title: "Sign in" };

const SignInEntry = async ({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) => {
  const connecting = oauthQueryOf(await searchParams) !== null;

  if (!connecting && (await getSession()) !== null) {
    redirect(VAULT_PAGE_PATH);
  }

  return <SignInForm />;
};

const SignInPage = ({ searchParams }: PageProps<"/sign-in">) => (
  <Suspense fallback={null}>
    <SignInEntry searchParams={searchParams} />
  </Suspense>
);

export default SignInPage;
