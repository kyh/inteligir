import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { COMMAND_DEVICE_PATH } from "@repo/contract/command-sign-in";

import { getSession } from "#/lib/auth-server.ts";
import { signInHref } from "#/lib/next-path.ts";

import { DeviceForm } from "./device-form.tsx";

export const metadata: Metadata = { title: "Sign in the inteligir command" };

const querySchema = z.object({ user_code: z.string().optional().catch(undefined) });

const DeviceEntry = async ({
  searchParams,
}: Pick<PageProps<"/connect/device">, "searchParams">) => {
  const { user_code: code } = querySchema.parse(await searchParams);
  const session = await getSession();

  if (session === null) {
    const search =
      code === undefined ? "" : `?${new URLSearchParams({ user_code: code }).toString()}`;

    redirect(signInHref({ pathname: COMMAND_DEVICE_PATH, search }));
  }

  return <DeviceForm code={code ?? ""} email={session.user.email} />;
};

const DevicePage = ({ searchParams }: PageProps<"/connect/device">) => (
  <Suspense fallback={null}>
    <DeviceEntry searchParams={searchParams} />
  </Suspense>
);

export default DevicePage;
