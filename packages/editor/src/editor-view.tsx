import {
  BlockMenuPlugin,
  BlockSelectionPlugin,
  CursorOverlayPlugin,
} from "@platejs/selection/react";
import { ListPlugin } from "@platejs/list/react";
import { KEYS } from "platejs";
import type { NodeComponents } from "platejs";
import type { EditorPlatePlugin } from "platejs/react";

import { BlockContextMenu } from "@repo/editor/block-context-menu";
import { DragKit } from "@repo/editor/block-draggable";
import { BlockList } from "@repo/editor/block-list";
import { BlockSelection } from "@repo/editor/block-selection";
import { CursorOverlay } from "@repo/editor/cursor-overlay";
import type { EditorProfile } from "@repo/editor/editor-profile";
import { EmbedPromptPlugin } from "@repo/editor/embed-prompt";
import { EmbedPrompt } from "@repo/editor/embed-url-dialog";
import { ViewPromptPlugin } from "@repo/editor/view-prompt";
import { ViewPrompt } from "@repo/editor/view-picker-dialog";
import { ButtonBlockElement } from "@repo/editor/nodes/button-node";
import { SyncedBlockElement } from "@repo/editor/nodes/synced-block-node";
import { ViewBlockElement } from "@repo/editor/nodes/view-block-node";
import { FindBar, FindMatchLeaf } from "@repo/editor/find-bar";
import { FindBarPlugin, FindMatchPlugin } from "@repo/editor/find-bar-kit";
import { FormulaInputElement } from "@repo/editor/formulas/formula-autocomplete";
import { HeadingCollapseKit } from "@repo/editor/heading-collapse";
import {
  ColumnGroupBasePlugin,
  ColumnItemBasePlugin,
} from "@repo/editor/headless/kits/column-base";
import { formulaPillBasePlugin } from "@repo/editor/headless/kits/inline-constructs-base";
import { EquationBasePlugin, InlineEquationBasePlugin } from "@repo/editor/headless/kits/math-base";
import { formulaInputBasePlugin } from "@repo/editor/headless/kits/picker-input-base";
import {
  canvasBasePlugin,
  chartBasePlugin,
  htmlBasePlugin,
} from "@repo/editor/headless/kits/rich-blocks-base";
import { tabGroupBasePlugin, tabPanelBasePlugin } from "@repo/editor/headless/kits/tabs-base";
import {
  breadcrumbBasePlugin,
  buttonBlockBasePlugin,
  syncedBlockBasePlugin,
  tocBasePlugin,
  viewBlockBasePlugin,
} from "@repo/editor/headless/kits/leaf-blocks-base";
import { classNameElement, semanticLeaf } from "@repo/editor/kits/kit-utils";
import { MentionInputElement } from "@repo/editor/mention/mention-input";
import { HEADING_ELEMENTS, ParagraphElement } from "@repo/editor/nodes/basic-block-nodes";
import { BlockquoteElement } from "@repo/editor/nodes/blockquote-node";
import { BreadcrumbElement } from "@repo/editor/nodes/breadcrumb-node";
import { CanvasElement } from "@repo/editor/nodes/canvas-node";
import { ChartElement } from "@repo/editor/nodes/chart-node";
import {
  CodeBlockElement,
  CodeLineElement,
  CodeSyntaxLeaf,
} from "@repo/editor/nodes/code-block-node";
import { ColumnElement, ColumnGroupElement } from "@repo/editor/nodes/column-node";
import { DateElement } from "@repo/editor/nodes/date-node";
import { EquationElement, InlineEquationElement } from "@repo/editor/nodes/equation-node";
import { FormulaPillElement } from "@repo/editor/nodes/formula-pill-node";
import { HrElement } from "@repo/editor/nodes/hr-node";
import { HtmlElement } from "@repo/editor/nodes/html-node";
import { ImageElement } from "@repo/editor/nodes/image-node";
import { LinkElement } from "@repo/editor/nodes/link-node";
import { MentionElement } from "@repo/editor/nodes/mention-node";
import { FileElement } from "@repo/editor/nodes/pdf-node";
import { remoteMediaElement } from "@repo/editor/nodes/remote-media-node";
import { TabGroupElement, TabPanelElement } from "@repo/editor/nodes/tab-nodes";
import { TableElement } from "@repo/editor/nodes/table-node";
import { TocBlockElement } from "@repo/editor/nodes/toc-block-node";
import { ToggleElement } from "@repo/editor/nodes/toggle-node";
import { SelectionToolbarKit } from "@repo/editor/selection-toolbar";
import { SlashInputElement } from "@repo/editor/slash-menu";
import { TocKit } from "@repo/editor/toc";
import { TouchToolbarKit } from "@repo/editor/touch-toolbar";

const COMPONENTS: NodeComponents = {
  [KEYS.p]: ParagraphElement,
  ...HEADING_ELEMENTS,
  [KEYS.blockquote]: BlockquoteElement,
  [KEYS.hr]: HrElement,
  [KEYS.bold]: semanticLeaf("strong"),
  [KEYS.italic]: semanticLeaf("em"),
  [KEYS.underline]: semanticLeaf("u"),
  [KEYS.strikethrough]: semanticLeaf("s"),
  [KEYS.code]: semanticLeaf("code", "whitespace-pre-wrap"),
  [KEYS.highlight]: semanticLeaf(
    "mark",
    "rounded-[2px] bg-amber-200/70 text-inherit dark:bg-amber-300/25",
  ),
  [KEYS.codeBlock]: CodeBlockElement,
  [KEYS.codeLine]: CodeLineElement,
  [KEYS.codeSyntax]: CodeSyntaxLeaf,
  [KEYS.table]: TableElement,
  [KEYS.tr]: classNameElement("tr", ""),
  [KEYS.td]: classNameElement("td", "min-w-24"),
  [KEYS.th]: classNameElement("th", "min-w-24"),
  [KEYS.link]: LinkElement,
  [KEYS.toggle]: ToggleElement,
  [ColumnGroupBasePlugin.key]: ColumnGroupElement,
  [ColumnItemBasePlugin.key]: ColumnElement,
  [KEYS.video]: remoteMediaElement("video"),
  [KEYS.mediaEmbed]: remoteMediaElement("page"),
  [KEYS.file]: FileElement,
  [KEYS.img]: ImageElement,
  [KEYS.date]: DateElement,
  [EquationBasePlugin.key]: EquationElement,
  [InlineEquationBasePlugin.key]: InlineEquationElement,
  [KEYS.mention]: MentionElement,
  [KEYS.mentionInput]: MentionInputElement,
  [formulaPillBasePlugin.key]: FormulaPillElement,
  [chartBasePlugin.key]: ChartElement,
  [canvasBasePlugin.key]: CanvasElement,
  [htmlBasePlugin.key]: HtmlElement,
  [tocBasePlugin.key]: TocBlockElement,
  [breadcrumbBasePlugin.key]: BreadcrumbElement,
  [viewBlockBasePlugin.key]: ViewBlockElement,
  [syncedBlockBasePlugin.key]: SyncedBlockElement,
  [buttonBlockBasePlugin.key]: ButtonBlockElement,
  [tabGroupBasePlugin.key]: TabGroupElement,
  [tabPanelBasePlugin.key]: TabPanelElement,
  [formulaInputBasePlugin.key]: FormulaInputElement,
  [KEYS.slashInput]: SlashInputElement,
  [FindMatchPlugin.key]: FindMatchLeaf,
};

const RENDERS = {
  [ListPlugin.key]: { render: { belowNodes: BlockList } },
  [BlockSelectionPlugin.key]: {
    render: {
      belowRootNodes: (props) => {
        if (props.attributes.className?.includes("slate-selectable") !== true) {
          return null;
        }

        return <BlockSelection pluginKey={BlockSelectionPlugin.key} />;
      },
    },
  },
  [BlockMenuPlugin.key]: { render: { aboveSlate: BlockContextMenu } },
  [CursorOverlayPlugin.key]: { render: { afterEditable: () => <CursorOverlay /> } },
  [FindBarPlugin.key]: { render: { afterEditable: () => <FindBar /> } },
  [EmbedPromptPlugin.key]: { render: { afterEditable: EmbedPrompt } },
  [ViewPromptPlugin.key]: { render: { afterEditable: ViewPrompt } },
} satisfies Record<string, Partial<EditorPlatePlugin>>;

const VIEW_PLUGINS = {
  desktop: [...HeadingCollapseKit, ...DragKit, ...SelectionToolbarKit, ...TocKit],
  touch: [...HeadingCollapseKit, ...TouchToolbarKit],
} satisfies Record<EditorProfile, unknown[]>;

/**
 * What a profile's editor draws over the kit's plugins: each node's component and each plugin's
 * render, by key, and the plugins that only draw. A kit holds no component, so its logic loads on
 * node, where the suites build an editor from it.
 */
export const editorViewOf = (profile: EditorProfile) => ({
  components: COMPONENTS,
  override: { plugins: RENDERS },
  viewPlugins: VIEW_PLUGINS[profile],
});
