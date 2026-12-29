interface PanelProps {
  children: React.ReactNode;
}

/** The filled block a section's controls sit in, with a line between its parts. */
export const Panel = ({ children }: PanelProps) => (
  <div className="bg-card shadow-surface-2 divide-border/60 divide-y rounded-xl px-4 *:py-4">
    {children}
  </div>
);

interface RowProps {
  /** One control, on the right. */
  action?: React.ReactNode;
  hint?: React.ReactNode;
  label: React.ReactNode;
}

/** A setting or a thing on a list. A wide control drops below the text where there is no room. */
export const Row = ({ action, hint, label }: RowProps) => (
  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
    <div className="min-w-0 flex-1 basis-48 space-y-0.5">
      <div className="wrap-anywhere">{label}</div>
      {hint === undefined ? null : (
        <div className="text-caption text-muted-foreground space-y-0.5 text-pretty">{hint}</div>
      )}
    </div>
    {action === undefined ? null : <div className="shrink-0">{action}</div>}
  </div>
);
