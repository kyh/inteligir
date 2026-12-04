import { useState } from "react";

import { useFrozen } from "@repo/editor/nodes/rich-block-lock";

export const useEditPopover = () => {
  const frozen = useFrozen();
  const [open, setOpen] = useState(false);

  if (open && frozen) {
    setOpen(false);
  }

  return {
    open,
    setOpen: (next: boolean) => {
      setOpen(next && !frozen);
    },
  };
};
