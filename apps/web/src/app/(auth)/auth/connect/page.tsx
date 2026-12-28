import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@repo/contract/paths";
import { readConsentRequest } from "@repo/service/auth/consent-request";
import type { ConsentRequest } from "@repo/service/auth/consent-request";
import { Skeleton } from "@repo/ui/components/skeleton";

import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { ConsentForm } from "#/app/(auth)/_components/consent-form.tsx";
import { getSession } from "#/lib/auth-server.ts";
import { oauthQueryOf } from "#/lib/oauth-query.ts";

export const metadata: Metadata = {
  title: "Connect an assistant",
};

const NOT_A_REQUEST: ConsentRequest = {
  kind: "refused",
  sentence: "This link isn't a request to connect. Start connecting again from your assistant.",
};

const Consent = async ({ searchParams }: Pick<PageProps<"/auth/connect">, "searchParams">) => {
  const query = oauthQueryOf(await searchParams);
  const request = query === null ? NOT_A_REQUEST : await readConsentRequest(query);

  if (request.kind === "refused") {
    return <AuthHeader title="This didn't connect" description={request.sentence} />;
  }

  if ((await getSession()) === null) {
    return redirect(`${LOGIN_PATH}?${query ?? ""}`);
  }

  return <ConsentForm ask={request} />;
};

const Page = ({ searchParams }: PageProps<"/auth/connect">) => (
  <main className="mx-auto flex w-full flex-col justify-center space-y-6 py-10 sm:w-[400px]">
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Consent searchParams={searchParams} />
    </Suspense>
  </main>
);

export default Page;
