// @license MIT, vendored from Fluid Functionalism (github.com/mickadesign/fluid-functionalism).
import type { ComponentType } from "react";

interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export type IconComponent = ComponentType<IconProps>;
