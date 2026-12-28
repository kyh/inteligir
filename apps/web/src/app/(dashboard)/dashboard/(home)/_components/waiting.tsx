import { Spinner } from "@repo/ui/components/spinner";

export const Waiting = (props: { children: React.ReactNode }) => (
  <output className="text-muted-foreground flex items-center gap-2 text-sm">
    <Spinner className="size-4" />
    {props.children}
  </output>
);
