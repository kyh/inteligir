import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import { viewsOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { CommandShortcut } from "@repo/ui/components/command";
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupActions,
  SidebarGroupLabel,
  SidebarHeader,
} from "@repo/ui/components/sidebar-core";
import {
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@repo/ui/components/sidebar-menu";
import { Tooltip } from "@repo/ui/components/tooltip";
import { hotkeyCaps, platformShortcutModifier } from "@repo/ui/lib/hotkey-spelling";
import { formatCount } from "@repo/ui/lib/plural";
import { useQuery } from "@tanstack/react-query";
import {
  FilterLines as FilterIcon,
  FolderPlus as FolderPlusIcon,
  LayersThree01 as WorkspaceIcon,
  SearchMd as SearchIcon,
  Settings01 as SettingsIcon,
  Trash01 as Trash2Icon,
  XClose as XIcon,
} from "@untitledui/icons";
import { ListPlusIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cellStanding } from "../cloud/cell-standing.ts";
import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { CellAnswer } from "../cloud/needs-connection.tsx";
import { isViewAt, workspaceHref, scopeAddress, viewAddress } from "../workspace-address.ts";
import { useWorkspaceAddress } from "../workspace-history.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { hotkeyFor } from "../shortcuts.ts";
import { WorkspaceTree, opensElsewhere } from "./workspace-tree.tsx";

export interface RailProps {
  readonly scope: WorkspaceScope;
  readonly openFile: string | null;
}

const SEARCH_HOTKEY = hotkeyFor("open-palette");

const SearchChord = () =>
  SEARCH_HOTKEY === null ? null : (
    <CommandShortcut
      aria-hidden
      className="opacity-0 transition-opacity duration-80 group-data-lit/menu-item:opacity-100"
      caps={hotkeyCaps(SEARCH_HOTKEY, platformShortcutModifier())}
    />
  );

const Count = ({ count }: { count: number }) => (
  <SidebarMenuBadge>{formatCount(count)}</SidebarMenuBadge>
);

const isLit = (scope: WorkspaceScope, openFile: string | null, row: WorkspaceScope) => {
  if (openFile !== null || scope.kind !== row.kind) {
    return false;
  }

  if (scope.kind === "parent" && row.kind === "parent") {
    return scope.parentId === row.parentId;
  }

  return true;
};

type ScopeLinkProps = RailProps &
  Omit<ComponentProps<typeof SidebarMenuButton>, "isActive" | "onClick" | "render"> & {
    readonly target: WorkspaceScope;
  };

const ScopeLink = ({ target, scope, openFile, ...props }: ScopeLinkProps) => {
  const commands = useWorkspaceCommands();
  const { words } = useWorkspaceAddress();

  return (
    <SidebarMenuButton
      {...props}
      isActive={words === null && isLit(scope, openFile, target)}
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

const ViewRows = ({ views }: { readonly views: readonly View[] }) => {
  const commands = useWorkspaceCommands();
  const address = useWorkspaceAddress();
  const smart = viewsOf(views, { kind: "all" });

  if (smart.length === 0) {
    return null;
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Smart folders</SidebarGroupLabel>
      <SidebarMenu aria-label="Smart folders">
        {smart.map((view) => (
          <SidebarMenuItem key={view.id}>
            <SidebarMenuButton
              icon={FilterIcon}
              isActive={isViewAt(view, address)}
              render={(link) => (
                <a {...link} href={workspaceHref(viewAddress(view))}>
                  {link.children}
                </a>
              )}
              onClick={(event) => {
                if (opensElsewhere(event)) {
                  return;
                }

                event.preventDefault();
                commands.showView(view);
              }}
            >
              {view.name}
            </SidebarMenuButton>
            <SidebarMenuAction
              aria-label={`Delete the view ${view.name}`}
              onClick={() => {
                commands.removeView(view.id);
              }}
            >
              <XIcon />
            </SidebarMenuAction>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
};

export const Rail = ({ scope, openFile }: RailProps) => {
  const commands = useWorkspaceCommands();
  const scopes = useQuery(useWorkspaceQueries().scopes());
  const counts = cellStanding(scopes);

  return (
    <>
      <SidebarHeader>
        <p className="m-0 flex h-8 min-w-0 items-center truncate px-2 text-subtitle font-semibold">
          Workspace
        </p>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu aria-label="Workspace">
            <SidebarMenuItem>
              <SidebarMenuButton
                icon={SearchIcon}
                onClick={() => {
                  commands.openPalette();
                }}
              >
                Search
                <SearchChord />
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <ScopeLink
                target={{ kind: "all" }}
                scope={scope}
                openFile={openFile}
                icon={WorkspaceIcon}
              >
                All files
                {counts.kind === "answered" ? <Count count={counts.data.total} /> : null}
              </ScopeLink>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <CellAnswer query={scopes} failed="Your folders couldn't be read.">
          {({ containers, views }) => (
            <>
              <ViewRows views={views} />
              <SidebarGroup>
                <SidebarGroupLabel>Folders</SidebarGroupLabel>
                <SidebarGroupActions>
                  <Tooltip content="New list" side="top">
                    <SidebarGroupAction
                      aria-label="New list"
                      onClick={() => {
                        commands.newList(null);
                      }}
                    >
                      <ListPlusIcon />
                    </SidebarGroupAction>
                  </Tooltip>
                  <Tooltip content="New folder" side="top">
                    <SidebarGroupAction
                      aria-label="New folder"
                      onClick={() => {
                        commands.newFolder(null);
                      }}
                    >
                      <FolderPlusIcon />
                    </SidebarGroupAction>
                  </Tooltip>
                </SidebarGroupActions>
                <WorkspaceTree containers={containers} scope={scope} openFile={openFile} />
              </SidebarGroup>
            </>
          )}
        </CellAnswer>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu aria-label="Deleted and Settings">
          <SidebarMenuItem>
            <ScopeLink
              target={{ kind: "deleted" }}
              scope={scope}
              openFile={openFile}
              icon={Trash2Icon}
            >
              Deleted
            </ScopeLink>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              icon={SettingsIcon}
              onClick={() => {
                commands.openSettings();
              }}
            >
              Settings
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
};
