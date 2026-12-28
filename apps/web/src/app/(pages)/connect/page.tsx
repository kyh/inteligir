import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SIGN_IN_PATH } from "@repo/contract/paths";
import { readConsentRequest } from "@repo/service/auth/consent-request";
import type { ConsentRequest } from "@repo/service/auth/consent-request";

import { AuthShell } from "#/components/auth-shell.tsx";
import { getSession } from "#/lib/auth-server.ts";
import { oauthQueryOf } from "#/lib/oauth-query.ts";

import { ConsentForm } from "./consent-form.tsx";

export const metadata: Metadata = { title: "Connect an assistant" };

const NOT_A_REQUEST: ConsentRequest = {
  kind: "refused",
  sentence: "This link isn't a request to connect. Start connecting again from your assistant.",
};

const ConsentEntry = async ({ searchParams }: Pick<PageProps<"/connect">, "searchParams">) => {
  const query = oauthQueryOf(await searchParams);
  const request = query === null ? NOT_A_REQUEST : await readConsentRequest(query);

  if (request.kind === "refused") {
    return <AuthShell title="This didn't connect" subtitle={request.sentence} />;
  }

  if ((await getSession()) === null) {
    redirect(`${SIGN_IN_PATH}?${query ?? ""}`);
  }

  return <ConsentForm ask={request} />;
};

const ConsentPage = ({ searchParams }: PageProps<"/connect">) => (
  <Suspense fallback={null}>
    <ConsentEntry searchParams={searchParams} />
  </Suspense>
);

export default ConsentPage;
