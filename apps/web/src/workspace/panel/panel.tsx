import type { AgentViewContext } from "@repo/client/agent-send";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui/components/tabs";
import { z } from "zod";
import { useStore } from "zustand";

import { AgentPanel } from "../agent/agent-panel.tsx";
import { usePageWorkspace } from "../cloud/workspace-context.tsx";
import { PANEL_TABS } from "../frame-store.ts";
import { InfoTab } from "./info-tab.tsx";

const panelTabSchema = z.enum(PANEL_TABS);

export interface PanelProps {
  readonly fileId: string | null;
  readonly viewContext: () => AgentViewContext | undefined;
}

const NoFile = () => (
  <p className="m-0 p-3 text-body text-muted-foreground">Select an file to see it here.</p>
);

export const Panel = ({ fileId, viewContext }: PanelProps) => {
  const { frame } = usePageWorkspace();
  const tab = useStore(frame.store, (state) => state.panelTab);

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        const next = panelTabSchema.safeParse(value);

        if (next.success) {
          frame.showPanelTab(next.data);
        }
      }}
      className="flex h-full min-h-0 flex-col"
    >
      <TabsList className="h-12 shrink-0 px-2">
        <TabsTrigger value="info">Info</TabsTrigger>
        <TabsTrigger value="agent">Agent</TabsTrigger>
      </TabsList>
      <TabsContent value="info" className="min-h-0 flex-1 overflow-y-auto">
        {fileId === null ? <NoFile /> : <InfoTab fileId={fileId} />}
      </TabsContent>
      <TabsContent value="agent" className="flex min-h-0 flex-1 flex-col">
        <AgentPanel viewContext={viewContext} />
      </TabsContent>
    </Tabs>
  );
};
