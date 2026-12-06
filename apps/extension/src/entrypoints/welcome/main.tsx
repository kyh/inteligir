import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { askWorker } from "#/messages.ts";
import "#/styles/globals.css";
import { Welcome } from "./app.tsx";

const container = document.querySelector("#root");

if (container === null) {
  throw new Error("the welcome page has no #root to mount into");
}

const firstLook = askWorker("status");

createRoot(container).render(
  <StrictMode>
    <Welcome ask={askWorker} firstLook={firstLook} />
  </StrictMode>,
);
