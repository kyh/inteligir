import { browser } from "wxt/browser";
import type { PublicPath } from "wxt/browser";
import { z } from "zod";

import { bytesOfDataUrl } from "./menus.ts";
import {
  areaAnswerSchema,
  cropBox,
  fitsWorkspace,
  pageSizeSchema,
  shootFullPage,
} from "./screenshot.ts";
import type { AreaPick, ShotDeps } from "./screenshot.ts";

const SELECT_AREA_SCRIPT = "/select-area.js" satisfies PublicPath;
const SHOT_ATTRIBUTE = "data-inteligir-shot";

export interface ShotTab {
  readonly id: number;
  readonly windowId: number;
}

const snapBytes = async (tab: ShotTab) => {
  try {
    const shown = await browser.tabs.captureVisibleTab(tab.windowId, { format: "png" });

    return await bytesOfDataUrl(shown);
  } catch {
    return null;
  }
};

const frameOf = async (bytes: Uint8Array<ArrayBuffer> | null) => {
  if (bytes === null) {
    return null;
  }

  try {
    return await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  } catch {
    return null;
  }
};

const blobBytes = async (canvas: OffscreenCanvas, options: ImageEncodeOptions) => {
  const blob = await canvas.convertToBlob(options);

  return await blob.bytes();
};

const encoded = async (canvas: OffscreenCanvas) => {
  const png = await blobBytes(canvas, { type: "image/png" });

  if (fitsWorkspace(png)) {
    return png;
  }

  const jpeg = await blobBytes(canvas, { quality: 0.85, type: "image/jpeg" });

  return fitsWorkspace(jpeg) ? jpeg : null;
};

const inTab = async <A extends unknown[], R>(
  tabId: number,
  func: (...args: A) => R,
  args: A,
  schema: z.ZodType<Awaited<R>>,
) => {
  try {
    const [frame] = await browser.scripting.executeScript({ args, func, target: { tabId } });
    const parsed = schema.safeParse(frame?.result);

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

const measurePage = () => ({
  pixelRatio: window.devicePixelRatio,
  scrollHeight: Math.max(
    document.documentElement.scrollHeight,
    document.body === null ? 0 : document.body.scrollHeight,
  ),
  scrollY: window.scrollY,
  viewportHeight: window.innerHeight,
  viewportWidth: window.innerWidth,
});

const scrollPageTo = async (top: number) => {
  window.scrollTo({ behavior: "instant", left: 0, top });
  // oxlint-disable-next-line promise/avoid-new -- a frame answers through a callback, which only a promise hands back to executeScript
  await new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(resolve);
    });
  });

  return window.scrollY;
};

const hideStuck = (attribute: string) => {
  for (const element of document.querySelectorAll<HTMLElement>("body *")) {
    const { position } = getComputedStyle(element);

    if ((position === "fixed" || position === "sticky") && !element.hasAttribute(attribute)) {
      element.setAttribute(attribute, element.style.getPropertyValue("visibility"));
      element.style.setProperty("visibility", "hidden", "important");
    }
  }
};

const showStuck = (attribute: string, scrollY: number) => {
  for (const element of document.querySelectorAll<HTMLElement>(`[${attribute}]`)) {
    const was = element.getAttribute(attribute) ?? "";
    element.removeAttribute(attribute);

    if (was === "") {
      element.style.removeProperty("visibility");
    } else {
      element.style.setProperty("visibility", was);
    }
  }

  window.scrollTo({ behavior: "instant", left: 0, top: scrollY });
};

const pause = async (ms: number) => {
  // oxlint-disable-next-line promise/avoid-new -- a timer answers through a callback, which only a promise hands to an await
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

export const shootVisible = async (tab: ShotTab) => await snapBytes(tab);

export const shootFull = async (tab: ShotTab) => {
  const deps: ShotDeps<ImageBitmap> = {
    holdStill: async () => {
      await inTab(tab.id, hideStuck, [SHOT_ATTRIBUTE], z.undefined());
    },
    letGo: async (scrollY) => {
      await inTab(tab.id, showStuck, [SHOT_ATTRIBUTE, scrollY], z.undefined());
    },
    measure: async () => await inTab(tab.id, measurePage, [], pageSizeSchema),
    pause,
    scrollTo: async (top) => await inTab(tab.id, scrollPageTo, [top], z.number()),
    snap: async () => await frameOf(await snapBytes(tab)),
    stillShown: async () => {
      try {
        const shown = await browser.tabs.get(tab.id);

        return shown.active;
      } catch {
        return false;
      }
    },
    stitch: async (size, draw) => {
      const canvas = new OffscreenCanvas(size.width, size.height);
      const context = canvas.getContext("2d");

      if (context === null) {
        return null;
      }

      await draw((frame, top) => {
        context.drawImage(frame, 0, top);
        frame.close();
      });

      return await encoded(canvas);
    },
  };

  return await shootFullPage(deps);
};

const UNAVAILABLE = { kind: "unavailable" } as const;

export const pickArea = async (tabId: number) => {
  try {
    const [frame] = await browser.scripting.executeScript({
      files: [SELECT_AREA_SCRIPT],
      target: { tabId },
    });

    const parsed = areaAnswerSchema.safeParse(frame?.result);

    return parsed.success ? parsed.data : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
};

export const shootArea = async (tab: ShotTab, pick: AreaPick) => {
  const frame = await frameOf(await snapBytes(tab));
  const box = frame === null ? null : cropBox(pick, frame);

  if (frame === null || box === null) {
    frame?.close();

    return null;
  }

  const canvas = new OffscreenCanvas(box.width, box.height);
  const context = canvas.getContext("2d");
  context?.drawImage(frame, box.left, box.top, box.width, box.height, 0, 0, box.width, box.height);
  frame.close();

  return context === null ? null : await encoded(canvas);
};
