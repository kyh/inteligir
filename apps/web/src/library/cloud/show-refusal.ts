import { refusalText } from "@repo/contract/rpc/refusal-text";
import { toast } from "@repo/ui/lib/toast";

export const showRefusal = (fallback: string) => (cause: unknown) => {
  toast.error(refusalText(cause, fallback));
};
