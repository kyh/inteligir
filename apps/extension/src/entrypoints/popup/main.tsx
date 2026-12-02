import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";

import { askWorker } from "../../messages.ts";
import "../../styles/globals.css";
import { Popup, saveOpenedTab } from "./app.tsx";

const container = document.querySelector("#root");

if (container === null) {
  throw new Error("the popup has no #root to mount into");
}

const activeTab = async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

  return tab?.id === undefined ? null : { id: tab.id, title: tab.title, url: tab.url };
};

const opened = saveOpenedTab(activeTab, askWorker);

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
