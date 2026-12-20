import { insertTable } from "@platejs/table";
import {
  AlignLeft as AlignLeftIcon,
  CursorClick01 as CursorClickIcon,
  LayoutGrid01 as LayoutGridIcon,
  Folder as FolderIcon,
  Link01 as LinkIcon,
  PenTool02 as PencilRulerIcon,
  BarChart10 as BarChart3Icon,
  Browser as AppWindowIcon,
  Calendar as CalendarIcon,
  ChevronRight as ChevronRightIcon,
  Code02 as Code2Icon,
  Columns02 as Columns2Icon,
  Columns03 as Columns3Icon,
  Film01 as FilmIcon,
  InfoCircle as InfoIcon,
  List as ListIcon,
  Minus as MinusIcon,
  Pilcrow01 as PilcrowIcon,
  CheckSquare as SquareCheckIcon,
  Table as Table2Icon,
  Dataflow03 as WorkflowIcon,
  LayoutAlt01 as PanelsTopLeftIcon,
} from "@untitledui/icons";
import {
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ListOrderedIcon,
  QuoteIcon,
  RadicalIcon,
  SigmaIcon,
} from "lucide-react";
import { KEYS } from "platejs";
import type { PlateEditor } from "platejs/react";

import type { IconComponent } from "@repo/ui/lib/icon";

import { turnIntoOption, turnIntoSelection } from "@repo/editor/block-transforms";
import type { TurnIntoId } from "@repo/editor/block-transforms";
import {
  insertCanvasBlock,
  insertChartBlock,
  insertHtmlBlock,
} from "@repo/editor/inserts/rich-blocks";
import { insertTabGroup } from "@repo/editor/inserts/tab-group";
import { EmbedPromptPlugin } from "@repo/editor/embed-prompt";
import { ViewPromptPlugin } from "@repo/editor/view-prompt";
import { insertHorizontalRule } from "@repo/editor/inserts/horizontal-rule";
import { insertColumnGroup } from "@repo/editor/inserts/column-group";
import { insertDate, insertMonthDate } from "@repo/editor/inserts/date";
import { insertEquation, insertInlineEquation } from "@repo/editor/inserts/equation";
import { insertToggle } from "@repo/editor/inserts/toggle";
import {
  insertBreadcrumb,
  insertButton,
  insertFileLink,
  insertToc,
} from "@repo/editor/inserts/leaf-blocks";

const insertMermaid = (editor: PlateEditor) => {
  turnIntoSelection(editor, turnIntoOption("code-block"));
  editor.tf.setNodes(
    { lang: "mermaid" },
    { match: (n) => n.type === editor.getType(KEYS.codeBlock) },
  );
  editor.tf.insertText("graph TD;");
  editor.tf.insertBreak();
  editor.tf.insertText("  A-->B;");
};

export interface SlashItem {
  icon: IconComponent;
  label: string;
  value: string;
  description: string;
  keywords?: string[];
  richBlock?: true;
  onSelect: (editor: PlateEditor) => void;
}

const turnIntoRow = (
  id: TurnIntoId,
  row: Pick<SlashItem, "description" | "icon" | "keywords" | "value">,
) =>
  ({
    ...row,
    label: turnIntoOption(id).label,
    onSelect: (editor) => {
      turnIntoSelection(editor, turnIntoOption(id));
    },
  }) satisfies SlashItem;

export const GROUPS: { group: string; items: SlashItem[] }[] = [
  {
    group: "Basic blocks",
    items: [
      turnIntoRow("text", {
        description: "Plain paragraph.",
        icon: PilcrowIcon,
        keywords: ["paragraph", "text"],
        value: "p",
      }),
      turnIntoRow("heading-1", {
        description: "Large section heading.",
        icon: Heading1Icon,
        keywords: ["title", "h1", "#"],
        value: "h1",
      }),
      turnIntoRow("heading-2", {
        description: "Medium section heading.",
        icon: Heading2Icon,
        keywords: ["subtitle", "h2", "##"],
        value: "h2",
      }),
      turnIntoRow("heading-3", {
        description: "Small section heading.",
        icon: Heading3Icon,
        keywords: ["subtitle", "h3", "###"],
        value: "h3",
      }),
      turnIntoRow("bulleted-list", {
        description: "Create a bulleted list.",
        icon: ListIcon,
        keywords: ["unordered", "ul", "-"],
        value: "ul",
      }),
      turnIntoRow("numbered-list", {
        description: "Create a numbered list.",
        icon: ListOrderedIcon,
        keywords: ["ordered", "ol", "1."],
        value: "ol",
      }),
      turnIntoRow("todo-list", {
        description: "Track tasks with checkboxes.",
        icon: SquareCheckIcon,
        keywords: ["checklist", "task", "checkbox", "[]"],
        value: "todo",
      }),
      {
        description: "Collapsible block.",
        icon: ChevronRightIcon,
        keywords: ["toggle", "collapsible", "details", "expandable", "+"],
        label: "Toggle",
        onSelect: (editor) => {
          insertToggle(editor);
        },
        value: "toggle",
      },
      turnIntoRow("quote", {
        description: "Capture a quote.",
        icon: QuoteIcon,
        keywords: ["citation", "quote", ">"],
        value: "blockquote",
      }),
      turnIntoRow("callout", {
        description: "Note, tip, important, warning or caution.",
        icon: InfoIcon,
        keywords: ["callout", "alert", "note", "warning", "tip", "admonition"],
        value: "callout",
      }),
      turnIntoRow("code-block", {
        description: "Capture a code snippet.",
        icon: Code2Icon,
        keywords: ["```", "fenced"],
        value: "code",
      }),
      {
        description: "Add a table with a header row.",
        icon: Table2Icon,
        keywords: ["grid", "rows", "columns"],
        label: "Table",
        onSelect: (editor) => {
          insertTable(editor, { colCount: 3, header: true, rowCount: 3 }, { select: true });
        },
        value: "table",
      },
      {
        description: "Display math block (KaTeX).",
        icon: RadicalIcon,
        keywords: ["math", "katex", "tex", "latex", "$$"],
        label: "Equation",
        onSelect: (editor) => {
          insertEquation(editor);
        },
        value: "equation",
      },
    ],
  },
  {
    group: "Advanced",
    items: [
      {
        description: "The note's headings, each a link to its own.",
        icon: AlignLeftIcon,
        keywords: ["toc", "contents", "outline", "headings"],
        label: "Table of contents",
        onSelect: (editor) => {
          insertToc(editor);
        },
        value: "toc",
      },
      {
        description: "The folders this note sits in.",
        icon: FolderIcon,
        keywords: ["breadcrumb", "path", "folder", "location"],
        label: "Breadcrumb",
        onSelect: (editor) => {
          insertBreadcrumb(editor);
        },
        value: "breadcrumb",
      },
      {
        description: "Show a folder's view or a smart folder, and edit it here.",
        icon: LayoutGridIcon,
        keywords: ["view", "linked", "database", "table", "board", "embed"],
        label: "Linked view",
        onSelect: (editor) => {
          editor.setOption(ViewPromptPlugin, "open", true);
        },
        value: "view",
      },
      {
        description: "Press to add a note's blocks here, or make a note from a template.",
        icon: CursorClickIcon,
        keywords: ["button", "template", "action", "repeat"],
        label: "Button",
        onSelect: (editor) => {
          insertButton(editor);
        },
        value: "button",
      },
      {
        description: "Peer views inspected one at a time.",
        icon: PanelsTopLeftIcon,
        keywords: ["tabs", "tab", "panels", "switch"],
        label: "Tabs",
        onSelect: (editor) => {
          insertTabGroup(editor);
        },
        richBlock: true,
        value: "tabs",
      },
      {
        description: "Bar, line, area or stacked-bar over labeled values.",
        icon: BarChart3Icon,
        keywords: ["chart", "graph", "bar", "line", "area", "plot", "data"],
        label: "Chart",
        onSelect: (editor) => {
          insertChartBlock(editor);
        },
        richBlock: true,
        value: "chart",
      },
      {
        description: "A rough spatial sketch with labels.",
        icon: PencilRulerIcon,
        keywords: ["canvas", "sketch", "draw", "wireframe", "spatial"],
        label: "Canvas",
        onSelect: (editor) => {
          insertCanvasBlock(editor);
        },
        richBlock: true,
        value: "canvas",
      },
      {
        description: "A sandboxed interactive HTML artifact.",
        icon: AppWindowIcon,
        keywords: ["html", "prototype", "interactive", "embed", "artifact"],
        label: "HTML",
        onSelect: (editor) => {
          insertHtmlBlock(editor);
        },
        richBlock: true,
        value: "html",
      },
      {
        description: "Two side-by-side columns.",
        icon: Columns2Icon,
        keywords: ["columns", "layout", "side", "split"],
        label: "2 columns",
        onSelect: (editor) => {
          insertColumnGroup(editor, 2);
        },
        richBlock: true,
        value: "columns-2",
      },
      {
        description: "Three side-by-side columns.",
        icon: Columns3Icon,
        keywords: ["columns", "layout", "grid"],
        label: "3 columns",
        onSelect: (editor) => {
          insertColumnGroup(editor, 3);
        },
        richBlock: true,
        value: "columns-3",
      },
      {
        description: "Diagram-as-code with live preview.",
        icon: WorkflowIcon,
        keywords: ["diagram", "chart", "flowchart", "graph", "mermaid"],
        label: "Mermaid diagram",
        onSelect: (editor) => {
          insertMermaid(editor);
        },
        value: "mermaid",
      },
    ],
  },
  {
    group: "Inline",
    items: [
      {
        description: "Link to another file in the workspace.",
        icon: LinkIcon,
        keywords: ["link", "page", "file", "mention", "[["],
        label: "Link to file",
        onSelect: (editor) => {
          insertFileLink(editor);
        },
        value: "file-link",
      },
      {
        description: "Inline date chip (today).",
        icon: CalendarIcon,
        keywords: ["date", "day", "today", "calendar", "@"],
        label: "Date",
        onSelect: (editor) => {
          insertDate(editor);
        },
        value: "date",
      },
      {
        description: "This month as a date chip (its first day).",
        icon: CalendarIcon,
        keywords: ["month", "date"],
        label: "Month",
        onSelect: (editor) => {
          insertMonthDate(editor);
        },
        value: "month",
      },
      {
        description: "Math within a sentence.",
        icon: SigmaIcon,
        keywords: ["math", "inline", "formula", "tex"],
        label: "Inline equation",
        onSelect: (editor) => {
          insertInlineEquation(editor);
        },
        value: "inline-equation",
      },
    ],
  },
  {
    group: "Media",
    items: [
      {
        description: "A video, tweet, PDF or page by URL, opened in your browser.",
        icon: FilmIcon,
        keywords: ["youtube", "tweet", "twitter", "pdf", "embed", "video", "link"],
        label: "Embed",
        onSelect: (editor) => {
          editor.setOption(EmbedPromptPlugin, "open", true);
        },
        value: "embed",
      },
    ],
  },
  {
    group: "Insert",
    items: [
      {
        description: "Visually divide blocks.",
        icon: MinusIcon,
        keywords: ["horizontal", "rule", "---"],
        label: "Divider",
        onSelect: (editor) => {
          insertHorizontalRule(editor);
        },
        value: "hr",
      },
    ],
  },
];
