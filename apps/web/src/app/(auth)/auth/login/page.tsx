import type { Metadata } from "next";
import { HAS_ACCOUNTS } from "@repo/service/auth/sign-in-method";

import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { EmailForm } from "#/app/(auth)/_components/email-form.tsx";
import { safeNextPath } from "#/app/(auth)/_components/next-path.ts";
import { PasswordForm } from "#/app/(auth)/_components/password-form.tsx";

export const metadata: Metadata = {
  title: "Sign in",
};

const Page = ({ searchParams }: PageProps<"/auth/login">) => {
  const nextPath = searchParams.then((query) => safeNextPath(query.nextPath));

  return (
    <main className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      {HAS_ACCOUNTS ? (
        <EmailForm nextPath={nextPath} />
      ) : (
        <>
          <AuthHeader
            title="Sign in"
            description="Use the password you set when you deployed this site."
          />
          <PasswordForm nextPath={nextPath} />
        </>
      )}
    </main>
  );
};

export default Page;
