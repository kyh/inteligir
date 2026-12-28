import { toast } from "@repo/ui/lib/toast";

export const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast.error("Could not copy");

    return;
  }

  toast.success("Copied");
};
