import { useState } from "react";
import type { ReactNode } from "react";
import { PlateElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { cn } from "@repo/ui/lib/cn";

import { useFrozen } from "@repo/editor/nodes/rich-block-lock";
import { stringProp } from "@repo/editor/headless/node-props";

export type Parse<T> = { ok: true; payload: T } | { ok: false; reason: string };

const RichBlockCard = ({
  actions,
  children,
  label,
}: {
  label: string;
  actions: ReactNode;
  children: ReactNode;
}) => (
  <div
    contentEditable={false}
    className="group/richblock relative my-2 rounded-md border border-border bg-muted/20"
  >
    <div className="flex items-center gap-1 border-b border-border/60 px-2 py-1">
      <span className="text-caption text-muted-foreground select-none">{label}</span>
      <span className="flex-1" />
      <span className="flex items-center gap-2 opacity-0 transition-opacity group-hover/richblock:opacity-100 pointer-coarse:opacity-100">
        {actions}
      </span>
    </div>
    {children}
  </div>
);

export const LockedContent = ({
  children,
  locked,
}: {
  children: Exclude<ReactNode, PromiseLike<unknown>>;
  locked: boolean;
}) => (locked ? <div contentEditable={false}>{children}</div> : children);

export const DegradedPayloadView = ({ reason, value }: { reason: string; value: string }) => (
  <div>
    <p className="px-2 pt-1 text-body text-amber-600 dark:text-amber-500">{reason}</p>
    <pre className="overflow-x-auto px-3 py-2 font-mono text-body whitespace-pre text-muted-foreground">
      {value}
    </pre>
  </div>
);

const PAYLOAD_BUTTON_CLASS =
  "rounded-md px-2 py-0.5 text-body text-muted-foreground hover:text-foreground";

const PayloadEditor = ({
  onCancel,
  onSave,
  stored,
  validate,
}: {
  stored: string;
  onCancel: () => void;
  validate: (value: string) => string | null;
  onSave: (value: string) => void;
}) => {
  const [draft, setDraft] = useState<{ over: string; text: string } | null>(null);
  const [refused, setRefused] = useState<{ reason: string; text: string } | null>(null);
  const value = draft?.text ?? stored;
  const stale = draft !== null && draft.over !== stored && draft.text !== stored;
  const refusal = refused?.text === value ? refused.reason : null;

  return (
    <div className="p-2">
      <textarea
        aria-label="Block payload"
        value={value}
        rows={Math.min(16, Math.max(4, value.split("\n").length + 1))}
        spellCheck={false}
        className={cn(
          "w-full resize-y rounded-md border bg-background p-2 font-mono text-body",
          refusal === null ? "border-border" : "border-destructive",
        )}
        onChange={(event) => {
          setDraft({ over: draft?.over ?? stored, text: event.target.value });
        }}
      />
      {refusal === null ? null : <p className="pt-1 text-body text-destructive">{refusal}</p>}
      {stale ? (
        <p className="pt-1 text-body text-amber-600 dark:text-amber-500">
          This block changed while you were editing it.
        </p>
      ) : null}
      <div className="flex justify-end gap-2 pt-1.5">
        <button type="button" className={PAYLOAD_BUTTON_CLASS} onClick={onCancel}>
          Cancel
        </button>
        {stale ? (
          <button
            type="button"
            className={PAYLOAD_BUTTON_CLASS}
            onClick={() => {
              setDraft(null);
            }}
          >
            Reload
          </button>
        ) : null}
        <button
          type="button"
          className="rounded-md bg-primary px-2 py-0.5 text-body text-primary-foreground"
          onClick={() => {
            const reason = validate(value);

            if (reason === null) {
              onSave(value);
            } else {
              setRefused({ reason, text: value });
            }
          }}
        >
          {stale ? "Save anyway" : "Save"}
        </button>
      </div>
    </div>
  );
};

const HeaderAction = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    className="text-body text-muted-foreground hover:text-foreground"
    onClick={onClick}
  >
    {label}
  </button>
);

type Mode = "view" | "structured" | "raw";

interface RichBlockSpec<T> {
  label: string;
  parse: (value: string) => Parse<T>;
  renderView: (payload: T) => ReactNode;
  titleOf?: (payload: T) => string | undefined;
  viewActions?: ReactNode;
  structured?: {
    label: string;
    renderEditor: (payload: T, write: (value: string) => void, value: string) => ReactNode;
  };
}

export const RichBlock = <T,>({
  label,
  parse,
  renderView,
  structured,
  titleOf,
  viewActions,
  ...props
}: PlateElementProps & RichBlockSpec<T>) => {
  const [mode, setMode] = useState<Mode>("view");
  const frozen = useFrozen();
  const value = stringProp(props.element, "value") ?? "";
  const parsed = parse(value);
  const shown = frozen ? "view" : mode;

  const toView = () => {
    setMode("view");
  };

  const write = (next: string) => {
    const path = props.editor.api.findPath(props.element);

    if (path !== undefined) {
      props.editor.tf.setNodes({ value: next }, { at: path });
    }
  };

  const body = () => {
    if (shown === "raw") {
      return (
        <PayloadEditor
          stored={value}
          validate={(next) => {
            const verdict = parse(next);

            return verdict.ok ? null : verdict.reason;
          }}
          onCancel={toView}
          onSave={(next) => {
            write(next);
            toView();
          }}
        />
      );
    }

    if (!parsed.ok) {
      return <DegradedPayloadView reason={parsed.reason} value={value} />;
    }

    if (shown === "structured" && structured !== undefined) {
      return <>{structured.renderEditor(parsed.payload, write, value)}</>;
    }

    return <>{renderView(parsed.payload)}</>;
  };

  return (
    <PlateElement {...props}>
      <RichBlockCard
        label={(parsed.ok ? titleOf?.(parsed.payload) : undefined) ?? label}
        actions={
          <>
            {shown === "view" ? viewActions : null}
            {shown === "view" && !frozen && structured !== undefined && parsed.ok ? (
              <HeaderAction
                label={structured.label}
                onClick={() => {
                  setMode("structured");
                }}
              />
            ) : null}
            {shown === "raw" || frozen ? null : (
              <HeaderAction
                label="Edit payload"
                onClick={() => {
                  setMode("raw");
                }}
              />
            )}
            {shown === "structured" ? <HeaderAction label="Done" onClick={toView} /> : null}
          </>
        }
      >
        {body()}
      </RichBlockCard>
      {props.children}
    </PlateElement>
  );
};
