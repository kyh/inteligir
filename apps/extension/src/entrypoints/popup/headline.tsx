import type { Outcome, Status } from "../../messages.ts";
import { outcomeLine } from "../../outcome-copy.ts";

interface HeadlineProps {
  readonly outcome: Outcome;
  readonly status: Status | null;
  readonly place?: string;
}

export const Headline = ({ outcome, status, place }: HeadlineProps) => {
  const line = outcomeLine(outcome, place);

  if (line.signIn && status !== null) {
    return (
      <a
        className="text-subtitle text-foreground underline"
        href={status.signInUrl}
        rel="noreferrer"
        target="_blank"
      >
        {line.text}
      </a>
    );
  }

  if (outcome.kind === "saved") {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-subtitle text-foreground">{line.text}</p>
        <p className="truncate text-body text-muted-foreground">{outcome.title}</p>
      </div>
    );
  }

  return (
    <p
      className="text-subtitle text-foreground"
      role={outcome.kind === "refused" ? "alert" : "status"}
    >
      {line.text}
    </p>
  );
};
