"use client";

import { useEffect, useMemo, useState } from "react";
import type { Answer, WorkflowGraph, WorkflowStep } from "@repo/contract/workflows/workflow-graph";
import { canConnect, missingIn } from "@repo/contract/workflows/workflow-graph";
import { cn } from "cn";
import type {
  Connection,
  Edge,
  EdgeChangeset,
  Node,
  NodeChangeset,
  NodeProps,
  ReactFlowInstance,
} from "@xyflow/react";
import { Background, Controls, Handle, Position, ReactFlow } from "@xyflow/react";

import { canvasHeight, connect, removeStep, waysOut } from "#/lib/workflow-canvas.ts";
import { KIND_WORDS, stepName } from "#/lib/workflow-words.ts";

type StepNode = Node<{ step: WorkflowStep }, "step">;

const FIT = { maxZoom: 1, minZoom: 0.75, padding: "24px" } as const;

const HANDLE = "size-3 rounded-full before:absolute before:-inset-x-3";

const WAY_WORDS = { no: "No", yes: "Yes" } as const;

const answerOf = (handle: string | null | undefined) =>
  handle === "yes" || handle === "no" ? handle : null;

const WayOut = ({ way }: { way: Answer | null }) => (
  <Handle
    id={way ?? "then"}
    type="source"
    position={Position.Bottom}
    className={cn(
      HANDLE,
      "before:top-0 before:-bottom-5",
      way === "yes" && "left-1/4",
      way === "no" && "left-3/4",
    )}
  >
    {way === null ? null : (
      <span className="text-caption text-muted-foreground pointer-events-none absolute top-1.5 left-full pl-1">
        {WAY_WORDS[way]}
      </span>
    )}
  </Handle>
);

const StepCard = ({ data: { step }, selected }: NodeProps<StepNode>) => {
  const missing = missingIn(step);

  return (
    <div
      className={cn(
        "bg-card shadow-surface-3 w-60 rounded-xl px-4 py-3",
        selected && "ring-foreground/40 ring-2",
      )}
    >
      {step.kind === "when" ? null : (
        <Handle
          type="target"
          position={Position.Top}
          className={cn(HANDLE, "before:-top-5 before:bottom-0")}
        />
      )}
      <p className="text-caption text-muted-foreground">{KIND_WORDS[step.kind]}</p>
      <p className="line-clamp-3 text-pretty">{stepName(step)}</p>
      {missing === null ? null : <p className="text-caption text-destructive">{missing}</p>}
      {waysOut(step).map((way) => (
        <WayOut key={way} way={way} />
      ))}
    </div>
  );
};

const NODE_TYPES = { step: StepCard };

const edgeId = (from: string, answer: Answer | null) => `${from}:${answer ?? "then"}`;

interface WorkflowCanvasProps {
  graph: WorkflowGraph;
  onChange: (graph: WorkflowGraph) => void;
  onSelect: (id: string) => void;
  selected: string;
}

/** A workflow's steps as cards to drag about and connect. */
export const WorkflowCanvas = ({ graph, onChange, onSelect, selected }: WorkflowCanvasProps) => {
  const [flow, setFlow] = useState<ReactFlowInstance<StepNode> | null>(null);
  const [sizes, setSizes] = useState<ReadonlyMap<string, StepNode["measured"]>>(new Map());
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const count = graph.steps.length;
  const [fit, setFit] = useState({ count, height: canvasHeight(graph) });

  if (fit.count !== count) {
    setFit({ count, height: canvasHeight(graph) });
  }

  useEffect(() => {
    if (fit.count > 0) {
      void flow?.fitView({ ...FIT, duration: 200 });
    }
  }, [fit, flow]);

  const nodes = useMemo(
    () =>
      graph.steps.map(
        (step) =>
          ({
            ariaLabel: `${KIND_WORDS[step.kind]}: ${missingIn(step) ?? stepName(step)}`,
            data: { step },
            deletable: step.kind !== "when",
            id: step.id,
            measured: sizes.get(step.id),
            position: { x: step.x, y: step.y },
            selected: step.id === selected,
            type: "step",
          }) satisfies StepNode,
      ),
    [graph, selected, sizes],
  );

  const edges = useMemo(
    () =>
      graph.edges.map(
        ({ answer, from, to }) =>
          ({
            id: edgeId(from, answer),
            selected: edgeId(from, answer) === selectedEdge,
            source: from,
            sourceHandle: answer ?? "then",
            target: to,
            type: "smoothstep",
          }) satisfies Edge,
      ),
    [graph, selectedEdge],
  );

  const changeNodes = (changes: NodeChangeset<StepNode>) => {
    const next = new Map(changes.applyTo(nodes).map((node) => [node.id, node]));
    setSizes(new Map([...next].map(([id, { measured }]) => [id, measured])));

    const picked = [...next.values()].find(
      (node) => node.selected === true && node.id !== selected,
    );

    if (picked !== undefined) {
      onSelect(picked.id);
    }

    let changed = graph;

    for (const { id, x, y } of graph.steps) {
      const node = next.get(id);

      if (node === undefined) {
        changed = removeStep(changed, id);
      } else if (node.position.x !== x || node.position.y !== y) {
        changed = {
          ...changed,
          steps: changed.steps.map((step) =>
            step.id === id ? { ...step, ...node.position } : step,
          ),
        };
      }
    }

    if (changed !== graph) {
      onChange(changed);
    }
  };

  const changeEdges = (changes: EdgeChangeset) => {
    const next = changes.applyTo(edges);
    const left = new Set(next.map(({ id }) => id));
    setSelectedEdge(next.find((edge) => edge.selected === true)?.id ?? null);

    if (graph.edges.some(({ answer, from }) => !left.has(edgeId(from, answer)))) {
      onChange({
        ...graph,
        edges: graph.edges.filter(({ answer, from }) => left.has(edgeId(from, answer))),
      });
    }
  };

  const join = ({ source, sourceHandle, target }: Connection) => {
    onChange(connect(graph, { answer: answerOf(sourceHandle), from: source, to: target }));
  };

  const isAllowed = ({ source, sourceHandle, target }: Connection | Edge) => {
    const answer = answerOf(sourceHandle);

    const others = graph.edges.filter((edge) => edge.from !== source || edge.answer !== answer);

    return canConnect({ ...graph, edges: others }, { answer, from: source, to: target });
  };

  return (
    <div
      className="bg-muted/40 border-border overflow-hidden rounded-xl border"
      style={{ height: fit.height }}
    >
      <ReactFlow
        aria-label="Steps of the workflow"
        edges={edges}
        fitView
        fitViewOptions={FIT}
        isValidConnection={isAllowed}
        minZoom={0.3}
        nodeTypes={NODE_TYPES}
        nodes={nodes}
        onConnect={join}
        onEdgesChange={changeEdges}
        onInit={setFlow}
        onNodesChange={changeNodes}
        preventScrolling={false}
        zoomOnScroll={false}
      >
        <Background />
        <Controls
          showInteractive={false}
          className="bg-card shadow-surface-3 overflow-hidden rounded-lg"
        />
      </ReactFlow>
    </div>
  );
};
