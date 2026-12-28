import { useId } from "react";

interface SectionProps {
  children: React.ReactNode;
  description: React.ReactNode;
  title: string;
}

/** One part of a dashboard page: what it is on the left, its controls on the right. */
export const Section = ({ children, description, title }: SectionProps) => {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="grid max-w-5xl grid-cols-1 gap-x-8 gap-y-6 border-t py-8 md:grid-cols-3"
    >
      <div className="space-y-1">
        <h2 id={id} className="text-base font-medium">
          {title}
        </h2>
        <div className="text-muted-foreground space-y-2 text-sm text-pretty">{description}</div>
      </div>
      <div className="min-w-0 space-y-8 md:col-span-2">{children}</div>
    </section>
  );
};
