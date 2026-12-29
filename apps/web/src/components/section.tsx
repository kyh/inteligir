import { useId } from "react";

interface SectionProps {
  children: React.ReactNode;
  description?: React.ReactNode;
  title: string;
}

/** One part of a dashboard page: its heading, a line on what it is for, then its panels. */
export const Section = ({ children, description, title }: SectionProps) => {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="space-y-1">
        <h2 id={id} className="text-subtitle text-strong">
          {title}
        </h2>
        {description === undefined ? null : (
          <div className="text-muted-foreground space-y-2 text-pretty">{description}</div>
        )}
      </div>
      {children}
    </section>
  );
};
