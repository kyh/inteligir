import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import { containerBranches } from "@repo/client/folder-paths";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@repo/ui/components/sidebar-menu";
import { cn } from "@repo/ui/lib/cn";
import { formatCount } from "@repo/ui/lib/plural";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight as ChevronRightIcon,
  DotsHorizontal as EllipsisIcon,
  File04 as FileTextIcon,
  Folder as FolderIcon,
} from "@untitledui/icons";
import { Fragment, useState } from "react";
import type { ComponentProps, MouseEvent } from "react";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { workspaceHref, scopeAddress } from "../workspace-address.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { usePref, windowLayout } from "../prefs.ts";
import type { ContainerNode } from "@repo/client/folder-paths";

const INDENT_PX = 12;
const ROW_START_PX = 22;

const indentOf = (depth: number) => ({
  paddingLeft: `${String(ROW_START_PX + depth * INDENT_PX)}px`,
});

export const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

interface Counted extends ContainerNode {
  readonly files: number;
}

interface TreeState {
  readonly scope: WorkspaceScope;
  readonly openFile: string | null;
  readonly isOpen: (id: string) => boolean;
  readonly toggle: (id: string) => void;
}

const Chevron = ({
  depth,
  open,
  title,
  onToggle,
}: {
  readonly depth: number;
  readonly open: boolean;
  readonly title: string;
  readonly onToggle: () => void;
}) => (
  <button
    type="button"
    tabIndex={-1}
    aria-expanded={open}
    aria-label={`${open ? "Close" : "Open"} ${title}`}
    className="absolute top-1/2 z-20 flex size-4 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground"
    style={{ left: `${String(4 + depth * INDENT_PX)}px` }}
    onClick={(event) => {
      event.stopPropagation();
      onToggle();
    }}
  >
    <ChevronRightIcon
      size={12}
      strokeWidth={1.5}
      className={cn("transition-transform duration-80", open ? "rotate-90" : "")}
    />
  </button>
);

type MenuAt = { readonly under: "more" } | { readonly under: "row"; readonly row: HTMLElement };

type ScopeRowProps = Omit<ComponentProps<typeof SidebarMenuButton>, "onClick" | "render"> & {
  readonly target: WorkspaceScope;
};

const ScopeRow = ({ target, ...props }: ScopeRowProps) => {
  const commands = useWorkspaceCommands();

  return (
    <SidebarMenuButton
      {...props}
      render={(link) => (
        <a {...link} href={workspaceHref(scopeAddress(target))}>
          {link.children}
        </a>
      )}
      onClick={(event) => {
        if (opensElsewhere(event)) {
          return;
        }

        event.preventDefault();
        commands.showScope(target);
      }}
    />
  );
};

const ContainerRow = ({
  node,
  depth,
  tree,
}: {
  readonly node: Counted;
  readonly depth: number;
  readonly tree: TreeState;
}) => {
  const commands = useWorkspaceCommands();
  const [menu, setMenu] = useState<MenuAt | null>(null);

  const lit =
    tree.openFile === null && tree.scope.kind === "parent" && tree.scope.parentId === node.id;

  const open = node.kind === "folder" && tree.isOpen(node.id);

  return (
    <SidebarMenuItem>
      {node.kind === "folder" ? (
        <Chevron
          depth={depth}
          open={open}
          title={node.title}
          onToggle={() => {
            tree.toggle(node.id);
          }}
        />
      ) : null}
      <ScopeRow
        target={{ kind: "parent", parentId: node.id }}
        isActive={lit}
        icon={FolderIcon}
        style={indentOf(depth)}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ row: event.currentTarget, under: "row" });
        }}
      >
        {node.title}
        <SidebarMenuBadge>{formatCount(node.files)}</SidebarMenuBadge>
      </ScopeRow>
      <DropdownMenu
        open={menu !== null}
        onOpenChange={(next) => {
          setMenu(next ? { under: "more" } : null);
        }}
      >
        <DropdownMenuTrigger render={<SidebarMenuAction aria-label={`More for ${node.title}`} />}>
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          anchor={menu?.under === "row" ? menu.row : undefined}
          side="bottom"
          align="start"
        >
          {node.kind === "folder" ? (
            <>
              <DropdownMenuItem
                onClick={() => {
                  commands.openFile(node.id);
                }}
              >
                Open folder note
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  commands.newNoteIn(node.id);
                }}
              >
                New note inside
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  commands.newFolder(node.id);
                }}
              >
                New folder inside…
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  commands.newList(node.id);
                }}
              >
                New list inside…
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuItem
            onClick={() => {
              commands.renameFolder(node.id, node.title);
            }}
          >
            Rename…
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              commands.deleteFolder(node.id, node.title);
            }}
          >
            Delete folder…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
};

const NoteRows = ({
  parentId,
  depth,
  tree,
}: {
  readonly parentId: string | null;
  readonly depth: number;
  readonly tree: TreeState;
}) => {
  const commands = useWorkspaceCommands();
  const answer = useQuery(useWorkspaceQueries().children(parentId)).data;

  if (answer === undefined) {
    return null;
  }

  return (
    <>
      {answer.children.map((note) => (
        <NoteRow
          key={note.id}
          id={note.id}
          title={note.title === "" ? "Untitled" : note.title}
          depth={depth}
          tree={tree}
        />
      ))}
      {parentId === null && answer.more ? (
        <SidebarMenuItem>
          <ScopeRow target={{ kind: "all" }} icon={EllipsisIcon} style={indentOf(depth)}>
            More in All files
          </ScopeRow>
        </SidebarMenuItem>
      ) : null}
      {parentId !== null && answer.more ? (
        <SidebarMenuItem>
          <SidebarMenuButton
            style={indentOf(depth)}
            onClick={() => {
              commands.showScope({ kind: "parent", parentId });
            }}
          >
            More…
          </SidebarMenuButton>
        </SidebarMenuItem>
      ) : null}
    </>
  );
};

const NoteRow = ({
  id,
  title,
  depth,
  tree,
}: {
  readonly id: string;
  readonly title: string;
  readonly depth: number;
  readonly tree: TreeState;
}) => {
  const commands = useWorkspaceCommands();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={tree.openFile === id}
        icon={FileTextIcon}
        style={indentOf(depth)}
        onClick={() => {
          commands.openFile(id);
        }}
      >
        {title}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

const Level = ({
  parentId,
  depth,
  tree,
  branches,
}: {
  readonly parentId: string | null;
  readonly depth: number;
  readonly tree: TreeState;
  readonly branches: ReadonlyMap<string | null, readonly Counted[]>;
}) => (
  <>
    {(branches.get(parentId) ?? []).map((node) => (
      <Fragment key={node.id}>
        <ContainerRow node={node} depth={depth} tree={tree} />
        {node.kind === "folder" && tree.isOpen(node.id) ? (
          <Level parentId={node.id} depth={depth + 1} tree={tree} branches={branches} />
        ) : null}
      </Fragment>
    ))}
    {parentId === null ? null : <NoteRows parentId={parentId} depth={depth} tree={tree} />}
  </>
);

const toggled = (ids: readonly string[], id: string) =>
  ids.includes(id) ? ids.filter((held) => held !== id) : [...ids, id];

export const WorkspaceTree = ({
  containers,
  scope,
  openFile,
}: {
  readonly containers: readonly Counted[];
  readonly scope: WorkspaceScope;
  readonly openFile: string | null;
}) => {
  const [closed, setClosed] = usePref(windowLayout, "railClosed");
  const branches = containerBranches(containers);

  const tree: TreeState = {
    isOpen: (id) => !closed.includes(id),
    openFile,
    scope,
    toggle: (id) => {
      setClosed(toggled(closed, id));
    },
  };

  return (
    <SidebarMenu aria-label="Folders">
      <Level parentId={null} depth={0} tree={tree} branches={branches} />
      <NoteRows parentId={null} depth={0} tree={tree} />
    </SidebarMenu>
  );
};
