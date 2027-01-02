import { Suspense } from "react";
import type { Metadata } from "next";
import { WORKFLOWS_PATH } from "@repo/contract/paths";

import { orpc, prefetch } from "#/orpc/server.tsx";
import { SignedIn } from "../../_components/signed-in.tsx";
import { Waiting } from "../../_components/waiting.tsx";
import { OpenWorkflow } from "../../_components/workflow.tsx";

export const metadata: Metadata = { title: "Workflow" };

type WorkflowPageProps = PageProps<"/dashboard/workflows/[id]">;

const SignedInWorkflow = async ({ params }: Pick<WorkflowPageProps, "params">) => {
  const { id } = await params;

  return (
    <SignedIn
      path={`${WORKFLOWS_PATH}/${id}`}
      prepare={() => {
        prefetch(orpc.workflows.read.queryOptions({ input: { id } }));
        prefetch(orpc.workflows.runs.queryOptions({ input: { id } }));
      }}
    >
      <OpenWorkflow key={id} id={id} />
    </SignedIn>
  );
};

const Page = ({ params }: WorkflowPageProps) => (
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 pt-6 pb-16 md:pt-10">
    <Suspense fallback={<Waiting>Opening</Waiting>}>
      <SignedInWorkflow params={params} />
    </Suspense>
  </div>
);

export default Page;
