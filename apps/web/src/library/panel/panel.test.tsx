import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { fakePageLibrary } from "../test-support/fake-page-library.test-utils.ts";
import { renderOnLibrary } from "../test-support/render-on-library.test-utils.tsx";
import { Panel } from "./panel.tsx";

const MESSAGE = { name: "Message the agent" };

describe("the panel", () => {
  it("keeps a message typed to the agent through Info and back", async () => {
    const { library } = fakePageLibrary();
    library.workspace.showPanelTab("agent");
    renderOnLibrary(
      <Panel itemId={null} viewContext={() => {}} flushOpen={vi.fn<() => Promise<void>>()} />,
      library,
    );

    fireEvent.change(screen.getByRole("textbox", MESSAGE), { target: { value: "Half a thought" } });
    fireEvent.click(screen.getByRole("tab", { name: "Info" }));
    await screen.findByText("Select an item to see it here.");
    expect(screen.queryByRole("textbox", MESSAGE)).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Agent" }));

    const field = await screen.findByRole("textbox", MESSAGE);
    expect(field).toHaveProperty("value", "Half a thought");
  });
});
