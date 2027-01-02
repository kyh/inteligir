"use client";

import { useId, useState } from "react";
import type {
  Answer,
  Trigger,
  WorkflowGraph,
  WorkflowStep,
} from "@repo/contract/workflows/workflow-graph";
import { stepAfter, TRIGGERS } from "@repo/contract/workflows/workflow-graph";
import type { AccessKey } from "@repo/contract/vault/vault-schema";
import { PLUGINS_PATH } from "@repo/contract/paths";
import { Button } from "@repo/ui/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@repo/ui/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@repo/ui/components/ui/select";
import { Switch } from "@repo/ui/components/ui/switch";
import { Textarea } from "@repo/ui/components/ui/textarea";
import Link from "next/link";

import { Panel } from "#/components/panel.tsx";
import { Section } from "#/components/section.tsx";
import {
  changeStep,
  connect,
  linesOf,
  removeStep,
  stepsToLeadTo,
  waysOut,
} from "#/lib/workflow-canvas.ts";
import { KIND_WORDS, stepWords, TRIGGER_WORDS } from "#/lib/workflow-words.ts";

interface ChoiceProps {
  label: string;
  onPick: (value: string) => void;
  options: readonly { label: string; value: string }[];
  value: string;
}

const Choice = ({ label, onPick, options, value }: ChoiceProps) => {
  const id = useId();

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onPick}>
        <SelectTrigger id={id} className="w-full" />
        <SelectContent>
          {options.map((option, index) => (
            <SelectItem key={option.value} index={index} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
};

interface WordsProps {
  hint?: string;
  label: string;
  max: number;
  onWrite: (text: string) => void;
  placeholder: string;
  start: string;
}

const Words = ({ hint, label, max, onWrite, placeholder, start }: WordsProps) => {
  const id = useId();
  const [text, setText] = useState(start);

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        maxLength={max}
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onWrite(event.target.value);
        }}
      />
      {hint === undefined ? null : <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
};

const ANY = "any";

const isTrigger = (value: string): value is Trigger => TRIGGERS.some((known) => known === value);

interface PartsProps<Step> {
  hooks: readonly AccessKey[];
  onChange: (step: WorkflowStep) => void;
  step: Step;
}

const WhenParts = ({
  hooks,
  onChange,
  step,
}: PartsProps<Extract<WorkflowStep, { kind: "when" }>>) => (
  <>
    <Choice
      label="What comes in"
      value={step.source}
      options={TRIGGERS.map((value) => ({ label: TRIGGER_WORDS[value], value }))}
      onPick={(source) => {
        if (isTrigger(source)) {
          onChange({ ...step, origin: null, source });
        }
      }}
    />
    {step.source === "webhook" ? (
      <Choice
        label="Which webhook"
        value={step.origin ?? ANY}
        options={[
          { label: "Any of them", value: ANY },
          ...hooks.map(({ id, name }) => ({ label: name, value: id })),
        ]}
        onPick={(origin) => {
          onChange({ ...step, origin: origin === ANY ? null : origin });
        }}
      />
    ) : null}
    {step.source === "page" ? null : (
      <p className="text-caption text-muted-foreground">
        It is set up under{" "}
        <Link href={PLUGINS_PATH} className="underline underline-offset-4">
          Plugins
        </Link>
        .
      </p>
    )}
  </>
);

const DoParts = ({ onChange, step }: PartsProps<Extract<WorkflowStep, { kind: "do" }>>) => (
  <>
    <Words
      label="What to do, in your own words"
      max={4000}
      placeholder="e.g. Add a link to it in the note on its topic"
      start={step.order}
      onWrite={(order) => {
        onChange({ ...step, order });
      }}
    />
    <Words
      label="Folders it may read and change"
      hint="One on each line. A / stands for the whole vault. It can always change the note that came in."
      max={2000}
      placeholder="e.g. Library"
      start={step.folders.join("\n")}
      onWrite={(text) => {
        onChange({ ...step, folders: linesOf(text) });
      }}
    />
    <Switch
      label="It may remove notes, five at most each time"
      checked={step.mayRemove}
      onToggle={() => {
        onChange({ ...step, mayRemove: !step.mayRemove });
      }}
    />
  </>
);

const Parts = (props: PartsProps<WorkflowStep>) => {
  const { onChange, step } = props;

  switch (step.kind) {
    case "when": {
      return <WhenParts {...props} step={step} />;
    }

    case "words": {
      return (
        <Words
          label="Words to look for"
          hint="One on each line. Any of them is enough, in capitals or not. This uses no AI."
          max={4000}
          placeholder={"e.g. invoice\nreceipt"}
          start={step.words.join("\n")}
          onWrite={(text) => {
            onChange({ ...step, words: linesOf(text) });
          }}
        />
      );
    }

    case "ask": {
      return (
        <Words
          label="A question with yes or no for an answer"
          max={1000}
          placeholder="e.g. Is this a recipe?"
          start={step.question}
          onWrite={(question) => {
            onChange({ ...step, question });
          }}
        />
      );
    }

    case "do": {
      return <DoParts {...props} step={step} />;
    }

    default: {
      return step satisfies never;
    }
  }
};

const WAY_LABELS = { no: "If no", yes: "If yes" } as const;

const NOWHERE = "end";

interface NextStepProps {
  from: string;
  graph: WorkflowGraph;
  onChange: (graph: WorkflowGraph) => void;
  way: Answer | null;
}

const NextStep = ({ from, graph, onChange, way }: NextStepProps) => (
  <Choice
    label={way === null ? "Then" : WAY_LABELS[way]}
    value={stepAfter(graph, from, way)?.id ?? NOWHERE}
    options={[
      { label: "Stop", value: NOWHERE },
      ...stepsToLeadTo(graph, from, way).map((step) => ({
        label: `${KIND_WORDS[step.kind]}: ${stepWords(step) || "not filled in yet"}`,
        value: step.id,
      })),
    ]}
    onPick={(to) => {
      onChange(connect(graph, { answer: way, from, to: to === NOWHERE ? null : to }));
    }}
  />
);

interface StepEditorProps {
  graph: WorkflowGraph;
  hooks: readonly AccessKey[];
  onChange: (graph: WorkflowGraph) => void;
  step: WorkflowStep;
}

/** What one step does and where it leads, as a form. */
export const StepEditor = ({ graph, hooks, onChange, step }: StepEditorProps) => (
  <Section title={KIND_WORDS[step.kind]}>
    <Panel>
      <FieldGroup>
        <Parts
          hooks={hooks}
          step={step}
          onChange={(changed) => {
            onChange(changeStep(graph, changed));
          }}
        />
      </FieldGroup>
      <FieldGroup>
        {waysOut(step).map((way) => (
          <NextStep key={way} from={step.id} graph={graph} onChange={onChange} way={way} />
        ))}
        {step.kind === "when" ? null : (
          <Button
            className="self-start"
            size="compact"
            variant="tertiary"
            onClick={() => {
              onChange(removeStep(graph, step.id));
            }}
          >
            Remove this step
          </Button>
        )}
      </FieldGroup>
    </Panel>
  </Section>
);
