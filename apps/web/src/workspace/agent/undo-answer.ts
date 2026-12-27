import { undoneNothing, undoSentence } from "@repo/client/agent-undo";
import { toast } from "@repo/ui/lib/toast";

export const announceUndo = (answer: Parameters<typeof undoSentence>[0]) => {
  const sentence = undoSentence(answer);

  if (undoneNothing(answer)) {
    toast.info(sentence);
  } else {
    toast.success(sentence);
  }
};
