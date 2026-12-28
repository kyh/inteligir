import { cn } from "cn";
import { Loader2Icon } from "lucide-react";

export const Spinner = ({ className, ...props }: React.ComponentProps<"svg">) => (
  <Loader2Icon
    data-slot="spinner"
    // oxlint-disable-next-line prefer-tag-over-role -- an svg; output cannot be one
    role="status"
    aria-label="Loading"
    className={cn("size-4 animate-spin", className)}
    {...props}
  />
);
