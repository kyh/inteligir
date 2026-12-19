import { viewsOf } from "@repo/contract/workspace/views";
import { Button } from "@repo/ui/components/button";
import { cn } from "@repo/ui/lib/cn";
import { Plus as PlusIcon } from "@untitledui/icons";
import { useQuery } from "@tanstack/react-query";
import type { MouseEvent, ReactNode } from "react";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { opensElsewhere } from "../sidebar/workspace-tree.tsx";
import { scopeAddress, viewAddress, workspaceHref } from "../workspace-address.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";

const Tab = ({
  href,
  current,
  onOpen,
  children,
}: {
  href: string;
  current: boolean;
  onOpen: () => void;
  children: ReactNode;
}) => (
  <a
    href={href}
    aria-current={current ? "page" : undefined}
    className={cn(
      "flex h-8 items-center border-b-2 px-2 text-body whitespace-nowrap",
      current
        ? "border-foreground text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground",
    )}
    onClick={(event: MouseEvent<HTMLAnchorElement>) => {
      if (!opensElsewhere(event)) {
        event.preventDefault();
        onOpen();
      }
    }}
  >
    {children}
  </a>
);

/**
 * A folder's tabs: its files as they are, then each of its views, then one to add a view.
 * Whatever sits beside them (a view's toolbar) rides at the end of the row.
 */
export const ViewTabs = ({
  folderId,
  current,
  children,
}: {
  folderId: string;
  current: string | null;
  children?: ReactNode;
}) => {
  const commands = useWorkspaceCommands();

  const views = viewsOf(useQuery(useWorkspaceQueries().scopes()).data?.views ?? [], {
    folderId,
    kind: "folder",
  });

  const scope = { kind: "parent", parentId: folderId } as const;

  return (
    <nav
      aria-label="Folder views"
      className="flex shrink-0 items-center gap-1 border-b border-border px-4"
    >
      <div className="flex min-w-0 items-center overflow-x-auto">
        <Tab
          href={workspaceHref(scopeAddress(scope))}
          current={current === null}
          onOpen={() => {
            commands.showScope(scope);
          }}
        >
          Files
        </Tab>
        {views.map((view) => (
          <Tab
            key={view.id}
            href={workspaceHref(viewAddress(view))}
            current={current === view.id}
            onOpen={() => {
              commands.showView(view);
            }}
          >
            {view.name}
          </Tab>
        ))}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Add a view"
          onClick={() => {
            commands.addView({ folderId, kind: "folder" });
          }}
        >
          <PlusIcon />
        </Button>
      </div>
      {children}
    </nav>
  );
};
