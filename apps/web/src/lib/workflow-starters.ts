import type { WorkflowGraph } from "@repo/contract/workflows/workflow-graph";

interface Starter {
  readonly graph: WorkflowGraph;
  readonly hint: string;
  readonly name: string;
}

/** Workflows to begin with. Each is an ordinary one, to change as its owner likes. */
export const STARTERS: readonly Starter[] = [
  {
    graph: {
      edges: [{ answer: null, from: "when", to: "file" }],
      steps: [
        { id: "when", kind: "when", origin: null, source: "x", x: 0, y: 0 },
        {
          folders: ["Library"],
          id: "file",
          kind: "do",
          mayRemove: false,
          order:
            "Find the note in Library on the topic this bookmark is about, and add a link to the bookmark's note there with one line on what it says. Make a new note when no topic fits.",
          x: 0,
          y: 160,
        },
      ],
    },
    hint: "Each new bookmark on X is added to a note on its topic.",
    name: "File X bookmarks by topic",
  },
  {
    graph: {
      edges: [
        { answer: null, from: "when", to: "ask" },
        { answer: "yes", from: "ask", to: "move" },
      ],
      steps: [
        { id: "when", kind: "when", origin: null, source: "page", x: 0, y: 0 },
        { id: "ask", kind: "ask", question: "Is this a recipe?", x: 0, y: 160 },
        {
          folders: ["Recipes"],
          id: "move",
          kind: "do",
          mayRemove: false,
          order: "Move the note to Recipes, and tag it with the meal and the main ingredient.",
          x: -140,
          y: 320,
        },
      ],
    },
    hint: "A page you save moves to Recipes when it is one.",
    name: "Collect the recipes I save",
  },
  {
    graph: {
      edges: [{ answer: null, from: "when", to: "log" }],
      steps: [
        { id: "when", kind: "when", origin: null, source: "webhook", x: 0, y: 0 },
        {
          folders: ["Inbox"],
          id: "log",
          kind: "do",
          mayRemove: false,
          order: "Add a line to Inbox/Log that says what arrived and from where.",
          x: 0,
          y: 160,
        },
      ],
    },
    hint: "Whatever a webhook sends becomes a line in one note.",
    name: "Log what webhooks send",
  },
  {
    graph: {
      edges: [],
      steps: [{ id: "when", kind: "when", origin: null, source: "page", x: 0, y: 0 }],
    },
    hint: "Only the trigger, to add your own steps to.",
    name: "New workflow",
  },
];
