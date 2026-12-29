import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LOGIN_PATH, SHARE_PATH } from "@repo/contract/paths";
import { Skeleton } from "@repo/ui/components/skeleton";

import { AuthHeader } from "#/app/(auth)/_components/auth-header.tsx";
import { SaveLink } from "#/app/(auth)/_components/save-link.tsx";
import { getSession } from "#/lib/auth-server.ts";
import { sharedLink } from "#/lib/shared-link.ts";

export const metadata: Metadata = {
  title: "Save a page",
};

const Shared = async ({ searchParams }: Pick<PageProps<"/share">, "searchParams">) => {
  const url = sharedLink(await searchParams);

  if (url === null) {
    return (
      <AuthHeader
        title="No link found"
        description="What you shared has no web address in it. Share a web page to save it."
      />
    );
  }

  if ((await getSession()) === null) {
    const nextPath = `${SHARE_PATH}?${new URLSearchParams({ url }).toString()}`;

    return redirect(`${LOGIN_PATH}?${new URLSearchParams({ nextPath }).toString()}`);
  }

  return <SaveLink url={url} />;
};

const Page = ({ searchParams }: PageProps<"/share">) => (
  <main className="mx-auto flex w-full flex-col justify-center space-y-6 py-10 sm:w-[350px]">
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Shared searchParams={searchParams} />
    </Suspense>
  </main>
);

export default Page;
