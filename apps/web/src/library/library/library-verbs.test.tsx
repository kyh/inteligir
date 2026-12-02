import { BULK_ITEMS_MAX } from "@repo/contract/library/library-wire";
import { createFakeCell } from "@repo/contract/test-support/fake-cell.test-utils";
import { toast } from "@repo/ui/lib/toast";
import { Toaster } from "@repo/ui/components/sonner";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemeProvider } from "#/components/theme-provider.tsx";

import { fakePageLibrary } from "../test-support/fake-page-library.test-utils.ts";
import { renderHookOnLibrary } from "../test-support/render-on-library.test-utils.tsx";
import type { CellCall } from "../test-support/fake-page-library.test-utils.ts";
import { useLibraryVerbs } from "./library-verbs.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const TWO_CALLS = BULK_ITEMS_MAX + 1;

const addressOf = (at: number) => `https://example.com/${String(at)}`;

const verbsOver = (
  cell: ReturnType<typeof createFakeCell>,
  answer?: (call: CellCall) => object | undefined,
) => {
  render(
    <ThemeProvider>
      <Toaster />
    </ThemeProvider>,
  );
  const { library } = fakePageLibrary({ answer, cell });

  return renderHookOnLibrary(useLibraryVerbs, library).result;
};

describe("a restore", () => {
  it("says what stayed in Deleted from every call it made", async () => {
    const cell = createFakeCell();

    const ids = Array.from({ length: TWO_CALLS }, (_, at) =>
      cell.seed.item({ deletedAt: 1, url: addressOf(at) }),
    );

    for (const at of [0, BULK_ITEMS_MAX]) {
      cell.seed.item({ url: addressOf(at) });
    }

    const verbs = verbsOver(cell);
    const restored = vi.spyOn(toast, "success");
    const held = vi.spyOn(toast, "info");

    await act(async () => {
      await verbs.current.restore({ ids, kind: "ids" });
    });

    expect(restored.mock.lastCall?.[0]).toBe(`Restored ${String(TWO_CALLS - 2)} items.`);
    expect(held).toHaveBeenCalledWith(
      "2 items stayed in Deleted: another item holds the same address.",
    );
  });
});

describe("a verb over a scope", () => {
  it("says so when the cell does not take it", async () => {
    const verbs = verbsOver(createFakeCell(), (call) => {
      if (call.path === "library.items.sweep") {
        throw new Error("the cell is down");
      }
    });

    const failed = vi.spyOn(toast, "error");

    await act(async () => {
      await verbs.current.tag(
        { count: 8512, kind: "scope", swept: { except: [], scope: { kind: "all" } } },
        { add: ["field"], remove: [] },
      );
    });

    expect(failed.mock.lastCall?.[0]).toBe("Those items couldn't be tagged.");
  });
});

describe("a delete", () => {
  it("that a refusal stops offers to undo what went, and only that", async () => {
    const cell = createFakeCell();
    const ids = Array.from({ length: TWO_CALLS }, () => cell.seed.item());
    let deletes = 0;

    const verbs = verbsOver(cell, (call) => {
      if (call.path === "library.items.delete") {
        deletes += 1;

        if (deletes === 2) {
          throw new Error("the cell is down");
        }
      }
    });

    const failed = vi.spyOn(toast, "error");

    await act(async () => {
      await verbs.current.remove({ ids, kind: "ids" });
    });
    expect(failed.mock.lastCall?.[0]).toBe(
      `Stopped after ${String(BULK_ITEMS_MAX)} of ${String(TWO_CALLS)}. The library didn't answer.`,
    );
    const restores = vi.spyOn(toast, "success");
    fireEvent.click(
      await within(screen.getByRole("region", { name: /^Notifications/u })).findByRole("button", {
        name: "Undo",
      }),
    );

    const restored = `Restored ${String(BULK_ITEMS_MAX)} items.`;
    await screen.findByText(restored);
    expect(restores.mock.lastCall?.[0]).toBe(restored);
    expect(
      [...cell.items().values()].filter((item) => item.fields.deletedAt !== null),
    ).toStrictEqual([]);
  });
});
