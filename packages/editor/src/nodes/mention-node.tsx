import { PlateElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { MentionChip } from "@repo/editor/mention/mention-chip";
import { stringProp } from "@repo/editor/headless/node-props";

export const MentionElement = (props: PlateElementProps) => {
  const itemId = stringProp(props.element, "key") ?? "";
  const title = stringProp(props.element, "value") ?? "";

  return (
    <PlateElement {...props} as="span" className="inline-block">
      <span contentEditable={false}>
        <MentionChip itemId={itemId} title={title} />
      </span>
      {props.children}
    </PlateElement>
  );
};
