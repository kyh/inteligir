"use client";

import dynamic from "next/dynamic";

export const WorkspaceRoot = dynamic(async () => await import("./workspace-layout.tsx"), {
  ssr: false,
});
