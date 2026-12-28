import type { Metadata } from "next";
import { Suspense } from "react";

import { SHARE_PAGE_PATH } from "@repo/contract/paths";

import { AuthShell } from "#/components/auth-shell.tsx";
import { getSession } from "#/lib/auth-server.ts";
import { sharedLink } from "#/lib/shared-link.ts";
import { ShareRoot } from "#/vault/share-root.tsx";

import { SignInForm } from "../sign-in/sign-in-form.tsx";

export const metadata: Metadata = { title: "Save a page" };

const ShareEntry = async ({ searchParams }: Pick<PageProps<"/share">, "searchParams">) => {
  const url = sharedLink(await searchParams);

  if (url === null) {
    return <AuthShell title="No link in that" subtitle="Share a web page, and it can be saved." />;
  }

  // Signing in comes back here, so the link isn't lost.
  return (await getSession()) === null ? (
    <SignInForm goTo={`${SHARE_PAGE_PATH}?${new URLSearchParams({ url }).toString()}`} />
  ) : (
    <ShareRoot url={url} />
  );
};

const SharePage = ({ searchParams }: PageProps<"/share">) => (
  <Suspense fallback={null}>
    <ShareEntry searchParams={searchParams} />
  </Suspense>
);

export default SharePage;
