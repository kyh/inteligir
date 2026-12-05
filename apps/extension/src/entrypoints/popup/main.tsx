import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";

import { askWorker } from "../../messages.ts";
import "../../styles/globals.css";
import { Popup } from "./app.tsx";

const container = document.querySelector("#root");

if (container === null) {
  throw new Error("the popup has no #root to mount into");
}

const opening = async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  return await askWorker("open", { tabId: tab?.id ?? null });
};

const opened = opening();

createRoot(container).render(
  <StrictMode>
    <Popup
      ask={askWorker}
      opened={opened}
      close={() => {
        window.close();
      }}
    />
  </StrictMode>,
);
