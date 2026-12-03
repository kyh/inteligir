import type { PlateElementProps } from "platejs/react";
import { PlateElement } from "platejs/react";

import { useRichBlocksLocked } from "@repo/editor/nodes/rich-block-lock";
import { InlineCombobox, matchesWords } from "@repo/editor/inline-combobox";
import { GROUPS } from "@repo/editor/slash-items";
import type { SlashItem } from "@repo/editor/slash-items";

const GROUP_OF = new Map(
  GROUPS.flatMap(({ group, items }) =>
    items.map((item) => [item, group] satisfies [SlashItem, string]),
  ),
);

const slashRowMatches = (item: SlashItem, query: string) =>
  matchesWords([item.value, item.label, GROUP_OF.get(item), ...(item.keywords ?? [])], query);

export const SlashInputElement = (props: PlateElementProps) => {
  const { element } = props;
  const locked = useRichBlocksLocked();

  const groups = locked
    ? GROUPS.map(({ group, items }) => ({
        group,
        items: items.filter((item) => item.richBlock !== true),
      }))
    : GROUPS;

  return (
    <PlateElement {...props} as="span">
      <InlineCombobox
        element={element}
        empty="No results"
        filter={slashRowMatches}
        groups={groups}
        trigger="/"
        variant="slash"
      >
        {(item) => (
          <>
            <div className="flex size-9 items-center justify-center rounded-md border border-foreground/15 bg-background [&_svg]:size-5 [&_svg]:text-muted-foreground">
              <item.icon />
            </div>
            <div className="ml-2.5 flex flex-1 flex-col truncate">
              <span>{item.label}</span>
              <span className="truncate text-body text-muted-foreground">{item.description}</span>
            </div>
          </>
        )}
      </InlineCombobox>
      {props.children}
    </PlateElement>
  );
};
