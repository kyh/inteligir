import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@repo/ui/components/dropdown-menu";
import { plural } from "@repo/ui/lib/plural";

import { copyText } from "../copy-text.ts";
import { useWorkspaceCommands } from "./workspace-commands-context.tsx";
import { targetCount } from "./workspace-selection.ts";
import type { Target } from "./workspace-selection.ts";
import type { ListedFile } from "@repo/client/workspace-queries";

export type MenuOpener = "pointer" | "key";

export interface FileMenuState {
  readonly row: ListedFile;
  readonly anchor: HTMLElement;
  readonly openedBy: MenuOpener;
  readonly target: Target;
  readonly subjects: readonly ListedFile[];
}

const DeletedVerbs = ({
  target,
  run,
}: {
  target: Target;
  run: (verb: () => void) => () => void;
}) => {
  const commands = useWorkspaceCommands();
  const count = targetCount(target);
  const many = count > 1;

  return (
    <>
      <DropdownMenuItem
        onClick={run(() => {
          commands.restore(target);
        })}
      >
        {many ? `Restore ${plural(count, "file")}` : "Restore"}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        onClick={run(() => {
          commands.purge(target);
        })}
      >
        {many ? `Delete ${plural(count, "file")} forever…` : "Delete forever…"}
      </DropdownMenuItem>
    </>
  );
};

const WorkspaceVerbs = ({
  menu,
  onQuickLook,
  run,
}: {
  menu: FileMenuState;
  onQuickLook: (row: ListedFile) => void;
  run: (verb: () => void) => () => void;
}) => {
  const commands = useWorkspaceCommands();
  const { row, subjects, target } = menu;
  const count = targetCount(target);
  const many = count > 1;

  const pinned =
    target.kind === "ids" && subjects.every((subject) => subject.fields.pinnedAt !== null);

  const { url } = row.fields;

  return (
    <>
      {many ? null : (
        <>
          <DropdownMenuItem
            onClick={run(() => {
              commands.openFile(row.id);
            })}
          >
            Open
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={run(() => {
              onQuickLook(row);
            })}
          >
            Quick Look
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      )}
      {url === null || many ? null : (
        <DropdownMenuItem
          onClick={run(() => {
            void copyText(url, "Address copied");
          })}
        >
          Copy address
        </DropdownMenuItem>
      )}
      {many || row.fields.kind === "url" ? null : (
        <DropdownMenuItem
          onClick={run(() => {
            commands.duplicate(row.id);
          })}
        >
          Duplicate
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onClick={run(commands.askAgent)}>
        {many ? `Ask the agent about ${plural(count, "file")}` : "Ask the agent"}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onClick={run(() => {
          commands.move(target);
        })}
      >
        {many ? `Move ${plural(count, "file")} to…` : "Move to…"}
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={run(() => {
          commands.pin(target, !pinned);
        })}
      >
        {pinned ? "Unpin" : "Pin"}
      </DropdownMenuItem>
      {url === null || many ? null : (
        <DropdownMenuItem
          onClick={run(() => {
            commands.refresh(row.id);
          })}
        >
          Read the page again
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        onClick={run(() => {
          commands.remove(target);
        })}
      >
        {many ? `Delete ${plural(count, "file")}` : "Delete"}
      </DropdownMenuItem>
    </>
  );
};

export const FileMenu = ({
  menu,
  onQuickLook,
  onClose,
}: {
  menu: FileMenuState | null;
  onQuickLook: (row: ListedFile) => void;
  onClose: () => void;
}) => {
  const run = (verb: () => void) => () => {
    onClose();
    verb();
  };

  return (
    <DropdownMenu
      open={menu !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      {menu === null ? null : (
        <DropdownMenuContent
          anchor={menu.anchor}
          side="bottom"
          align="start"
          openedByKey={menu.openedBy === "key"}
        >
          {menu.row.fields.deletedAt === null ? (
            <WorkspaceVerbs menu={menu} onQuickLook={onQuickLook} run={run} />
          ) : (
            <DeletedVerbs target={menu.target} run={run} />
          )}
        </DropdownMenuContent>
      )}
    </DropdownMenu>
  );
};
