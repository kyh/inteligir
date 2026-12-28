import { UiProvider } from "@repo/ui/components/ui-provider";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { readConnection } from "#/lib/connection.ts";
import { heldSaves } from "#/lib/save-queue.ts";
import "#/assets/globals.css";
import { Options } from "./app.tsx";

const container = document.querySelector("#root");

if (container === null) {
  throw new Error("the options page has no #root to mount into");
}

const [connection, held] = await Promise.all([readConnection(), heldSaves()]);

createRoot(container).render(
  <StrictMode>
    <UiProvider>
      <Options connection={connection} held={held} />
    </UiProvider>
  </StrictMode>,
);
