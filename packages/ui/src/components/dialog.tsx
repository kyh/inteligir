"use client";
// @license MIT, vendored from Fluid Functionalism (github.com/mickadesign/fluid-functionalism).

import type { HTMLAttributes } from "react";
import type { HTMLProps } from "@base-ui/react/types";
import { motion } from "motion/react";

import { Elevated } from "@repo/ui/lib/elevated";
import { motionProps, motionStyle } from "@repo/ui/lib/motion-style";
import type { MotionConflictHandler } from "@repo/ui/lib/motion-style";
import { radius } from "@repo/ui/lib/radius";
import { spring } from "@repo/ui/lib/springs";
import { cn } from "@repo/ui/lib/cn";

const DIALOG_OFFSET = 4;

const BACKDROP_CLASSES =
  "fixed inset-0 min-h-dvh bg-black/40 supports-[-webkit-touch-callout:none]:absolute dark:bg-black/80";

const renderDialogBackdrop = (backdropProps: HTMLProps<HTMLDivElement>) => {
  const { style: _style, ...rest } = motionProps(backdropProps);

  return (
    <motion.div
      {...rest}
      className={cn(BACKDROP_CLASSES, "z-50")}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: spring.slow }}
      exit={{ opacity: 0, transition: spring.slow.exit }}
    />
  );
};

interface DialogCardProps extends Omit<HTMLAttributes<HTMLDivElement>, MotionConflictHandler> {
  popupProps: HTMLProps<HTMLDivElement>;
}

const DialogCard = ({ popupProps, className, style, ...props }: DialogCardProps) => {
  const { style: baseStyle, ...rest } = motionProps(popupProps);

  return (
    <Elevated
      {...rest}
      {...props}
      offset={DIALOG_OFFSET}
      className={cn(
        "fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 p-6 focus:outline-none",
        radius.container,
        className,
      )}
      style={motionStyle(baseStyle, style)}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1, transition: spring.slow }}
      exit={{ opacity: 0, scale: 0.97, transition: spring.slow.exit }}
    />
  );
};

export { DialogCard, renderDialogBackdrop };
