import { cn } from "@repo/ui/lib/cn";

export const Row = ({
  label,
  description,
  stacked = false,
  children,
}: {
  label: string;
  description?: React.ReactNode;
  stacked?: boolean;
  children?: React.ReactNode;
}) => (
  <div
    className={cn(
      "flex gap-x-6 gap-y-3 border-b border-border py-3.5 last:border-b-0",
      stacked ? "flex-col" : "items-center justify-between",
    )}
  >
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className="m-0 text-body text-foreground">{label}</p>
      {description === undefined ? null : (
        <p className="m-0 text-caption text-muted-foreground">{description}</p>
      )}
    </div>
    {children === undefined ? null : (
      <div className={cn("min-w-0 text-body", stacked ? "w-full" : "shrink-0")}>{children}</div>
    )}
  </div>
);

export const Section = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-8">
    <h2 id={`${id}-heading`} className="m-0 text-title font-semibold">
      {title}
    </h2>
    <div className="mt-1">{children}</div>
  </section>
);
