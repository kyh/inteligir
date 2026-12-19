import { BlockMenuPlugin, BlockSelectionPlugin } from "@platejs/selection/react";
import {
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  Copy01 as CopyIcon,
  FileDownload02 as FileOutputIcon,
  RefreshCw01 as SyncIcon,
  Trash01 as Trash2Icon,
} from "@untitledui/icons";
import { useEditorPlugin, usePluginOption } from "platejs/react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@repo/ui/components/dropdown-menu";
import { toast } from "@repo/ui/lib/toast";

import { TURN_INTO, moveBlocks, turnIntoBlocks } from "@repo/editor/block-transforms";
import { extractBlocksToNote } from "@repo/editor/extract-note";
import { syncedCopyText } from "@repo/editor/synced-copy";

export const BlockMenu = () => {
  const { api, editor } = useEditorPlugin(BlockMenuPlugin);
  const openId = usePluginOption(BlockMenuPlugin, "openId");
  const position = usePluginOption(BlockMenuPlugin, "position");

  const { x, y } = position;

  const anchor = () => ({
    getBoundingClientRect: () => DOMRect.fromRect({ height: 0, width: 0, x, y }),
  });

  const selectedPaths = () =>
    editor
      .getApi(BlockSelectionPlugin)
      .blockSelection.getNodes({ sort: true })
      .map(([, path]) => path);

  const blockTf = editor.getTransforms(BlockSelectionPlugin).blockSelection;
  const blockApi = editor.getApi(BlockSelectionPlugin).blockSelection;

  const extract = async () => {
    const created = await extractBlocksToNote(editor, selectedPaths());

    if (created !== null) {
      blockApi.clear();
    }
  };

  const copySynced = async () => {
    const text = syncedCopyText(editor, selectedPaths());

    if (text === null) {
      toast.error("This block can't be synced yet.");

      return;
    }

    await navigator.clipboard.writeText(text);
    toast.success("Copied. Paste it into any note to show this block there.");
  };

  return (
    <DropdownMenu
      open={openId !== null}
      onOpenChange={(open) => {
        if (!open) {
          api.blockMenu.hide();
        }
      }}
    >
      <DropdownMenuContent anchor={anchor} side="bottom" align="start" className="max-h-[70vh]">
        <DropdownMenuItem
          onClick={() => {
            blockTf.duplicate();
          }}
        >
          <CopyIcon />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            moveBlocks(editor, selectedPaths(), "up");
          }}
        >
          <ArrowUpIcon />
          Move up
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            moveBlocks(editor, selectedPaths(), "down");
          }}
        >
          <ArrowDownIcon />
          Move down
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            void extract();
          }}
        >
          <FileOutputIcon />
          Extract to new note…
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            void copySynced();
          }}
        >
          <SyncIcon />
          Copy as synced block
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            blockTf.removeNodes();
          }}
        >
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Turn into</DropdownMenuLabel>
          {TURN_INTO.map((opt) => (
            <DropdownMenuItem
              key={opt.id}
              onClick={() => {
                turnIntoBlocks(editor, selectedPaths(), opt);
              }}
            >
              {opt.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
