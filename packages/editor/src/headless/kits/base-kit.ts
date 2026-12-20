import { MarkdownKit } from "@repo/editor/headless/kits/markdown-kit";
import { NoteSectionPlugin } from "@repo/editor/headless/kits/note-section";

import { BasicBlocksBaseKit } from "./basic-blocks-base.ts";
import { BasicMarksBaseKit } from "./basic-marks-base.ts";
import { CodeBlockBaseKit } from "./code-block-base.ts";
import { ColumnBaseKit } from "./column-base.ts";
import { DateBaseKit } from "./date-base.ts";
import { EmbedBaseKit } from "./embed-base.ts";
import { ImageBaseKit } from "./image-base.ts";
import { InlineConstructsBaseKit } from "./inline-constructs-base.ts";
import { LeafBlocksBaseKit } from "./leaf-blocks-base.ts";
import { LinkBaseKit } from "./link-base.ts";
import { ListBaseKit } from "./list-base.ts";
import { MathBaseKit } from "./math-base.ts";
import { MentionBaseKit } from "./mention-base.ts";
import { PickerInputBaseKit } from "./picker-input-base.ts";
import { RichBlocksBaseKit } from "./rich-blocks-base.ts";
import { TableBaseKit } from "./table-base.ts";
import { TabsBaseKit } from "./tabs-base.ts";
import { ToggleBaseKit } from "./toggle-base.ts";

export const BASE_KIT = [
  ...BasicMarksBaseKit,
  ...BasicBlocksBaseKit,
  ...CodeBlockBaseKit,
  ...TableBaseKit,
  ...ListBaseKit,
  ...LinkBaseKit,
  ...ToggleBaseKit,
  ...ColumnBaseKit,
  ...EmbedBaseKit,
  ...ImageBaseKit,
  ...DateBaseKit,
  ...MathBaseKit,
  ...MentionBaseKit,
  ...PickerInputBaseKit,
  ...InlineConstructsBaseKit,
  ...RichBlocksBaseKit,
  ...LeafBlocksBaseKit,
  ...TabsBaseKit,
  ...MarkdownKit,
  NoteSectionPlugin,
];
