import { Spinner } from "@repo/ui/components/spinner";

export const Waiting = (props: { children: React.ReactNode }) => (
  <output className="text-muted-foreground flex items-center gap-2">
    <Spinner />
    {props.children}
  </output>
);
