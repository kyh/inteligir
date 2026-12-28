import { useId } from "react";

interface ConnectionProps {
  action?: React.ReactNode;
  children?: React.ReactNode;
  detail: React.ReactNode;
  name: string;
}

/** One place bookmarks come from: what it is, what to press, and what setting it up takes. */
export const Connection = ({ action, children, detail, name }: ConnectionProps) => {
  const id = useId();

  return (
    <section aria-labelledby={id} className="space-y-4 rounded-xl border p-4">
      <div className="space-y-1">
        <div className="flex min-h-7 items-center justify-between gap-4">
          <h3 id={id} className="text-subtitle text-strong">
            {name}
          </h3>
          {action}
        </div>
        <div className="text-muted-foreground space-y-2 text-pretty">{detail}</div>
      </div>
      {children}
    </section>
  );
};
