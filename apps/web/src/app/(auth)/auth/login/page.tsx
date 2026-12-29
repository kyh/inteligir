import type { Metadata } from "next";

import { AuthForm } from "#/app/(auth)/_components/auth-form.tsx";
import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { safeNextPath } from "#/app/(auth)/_components/next-path.ts";

export const metadata: Metadata = {
  title: "Sign in",
};

const Page = ({ searchParams }: PageProps<"/auth/login">) => (
  <main className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
    <AuthHeader
      title="Sign in"
      description="Use the password you set when you deployed this site."
    />
    <AuthForm nextPath={searchParams.then(({ nextPath }) => safeNextPath(nextPath))} />
  </main>
);

export default Page;
