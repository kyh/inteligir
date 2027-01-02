"use client";

import { useState } from "react";
import { Button } from "@repo/ui/components/ui/button";

import { Plugin } from "./plugin.tsx";

interface SetUpPluginProps {
  children: React.ReactNode;
  detail: React.ReactNode;
  name: string;
}

/** A plugin that isn't connected yet, and what connecting it takes behind a button. */
export const SetUpPlugin = ({ children, detail, name }: SetUpPluginProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Plugin
      name={name}
      detail={detail}
      action={
        <Button
          variant="tertiary"
          size="compact"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
        >
          {open ? "Close" : `Set up ${name}`}
        </Button>
      }
    >
      {open ? <div className="space-y-6">{children}</div> : null}
    </Plugin>
  );
};
