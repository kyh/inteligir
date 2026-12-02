import type { TElement } from "platejs";
import { PlateElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { stringProp } from "@repo/editor/headless/node-props";

const hostsBlockContent = (element: TElement) => stringProp(element, "listStyleType") !== undefined;

const blockElement = (as: keyof HTMLElementTagNameMap, className: string) =>
  function Element(props: PlateElementProps) {
    return (
      <PlateElement
        {...props}
        as={hostsBlockContent(props.element) ? "div" : as}
        className={className}
      />
    );
  };

const heading = (as: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") =>
  blockElement(as, "relative px-0.5");

export const ParagraphElement = blockElement("p", "px-0.5");

export const HEADING_ELEMENTS = {
  h1: heading("h1"),
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  h5: heading("h5"),
  h6: heading("h6"),
};
