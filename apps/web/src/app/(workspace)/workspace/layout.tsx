import { connection } from "next/server";

import { WorkspaceRoot } from "#/workspace/workspace-root.tsx";

import "#/workspace/styles/globals.css";

export const instant = false;

const WorkspaceLayout = async ({ children }: LayoutProps<"/workspace">) => {
  await connection();

  return (
    <>
      <WorkspaceRoot />
      {children}
    </>
  );
};

export default WorkspaceLayout;
