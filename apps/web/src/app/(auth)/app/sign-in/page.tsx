import type { Metadata } from "next";
import { Suspense } from "react";

import { skipWhenSignedIn } from "#/lib/auth-server.ts";
import { authPageReturn } from "#/lib/next-path.ts";

import { SignInForm } from "./sign-in-form.tsx";

export const metadata: Metadata = { title: "Sign in" };

const SignInEntry = async ({ searchParams }: Pick<PageProps<"/app/sign-in">, "searchParams">) => {
  const back = authPageReturn(await searchParams);
  await skipWhenSignedIn(back);

  return <SignInForm back={back} />;
};

const SignInPage = ({ searchParams }: PageProps<"/app/sign-in">) => (
  <Suspense fallback={null}>
    <SignInEntry searchParams={searchParams} />
  </Suspense>
);

export default SignInPage;
