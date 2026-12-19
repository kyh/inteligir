import { ElementApi, TextApi } from "platejs";
import type { Descendant } from "platejs";

import { shownTitle } from "@repo/contract/items/item-name";
import { FORMULA_PILL_KEY } from "@repo/editor/headless/dialect-node-keys";
import { workspaceTitles } from "@repo/editor/host-io";
import { stringProp } from "@repo/editor/headless/node-props";

export const shownText: (node: Descendant) => string = (node: Descendant) => {
  if (TextApi.isText(node)) {
    return node.text;
  }

  if (!ElementApi.isElement(node)) {
    return "";
  }

  switch (node.type) {
    case "mention": {
      const key = stringProp(node, "key");
      const now = key === undefined ? undefined : workspaceTitles.getState()?.byId.get(key);

      return shownTitle(now ?? stringProp(node, "value") ?? "");
    }

    case "date": {
      return stringProp(node, "date") ?? "";
    }

    case FORMULA_PILL_KEY: {
      return stringProp(node, "display") ?? "";
    }

    default: {
      return node.children.map(shownText).join("");
    }
  }
};
