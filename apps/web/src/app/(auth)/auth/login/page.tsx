import type { Metadata } from "next";
import { SENDS_EMAIL } from "@repo/service/auth/email-code";

import { EmailForm } from "#/app/(auth)/_components/email-form.tsx";
import { safeNextPath } from "#/app/(auth)/_components/next-path.ts";

export const metadata: Metadata = {
  title: "Sign in",
};

const Page = ({ searchParams }: PageProps<"/auth/login">) => {
  const nextPath = searchParams.then((query) => safeNextPath(query.nextPath));

  return (
    <main className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-87.5">
      <EmailForm nextPath={nextPath} sendsEmail={SENDS_EMAIL} />
    </main>
  );
};

export default Page;
