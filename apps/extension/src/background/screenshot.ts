import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { z } from "zod";

export const SHOT_MAX_PIXELS = 32_000;
export const SHOT_MAX_STOPS = 40;
const CAPTURE_GAP_MS = 550;
const AREA_MIN_PX = 4;

export const pageSizeSchema = z.object({
  pixelRatio: z.number().positive(),
  scrollHeight: z.number().nonnegative(),
  scrollY: z.number(),
  viewportHeight: z.number().positive(),
  viewportWidth: z.number().positive(),
});

export type PageSize = z.infer<typeof pageSizeSchema>;

const areaPickSchema = z.object({
  height: z.number(),
  viewportWidth: z.number().positive(),
  width: z.number(),
  x: z.number(),
  y: z.number(),
});

export type AreaPick = z.infer<typeof areaPickSchema>;

export const areaAnswerSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("picked"), pick: areaPickSchema }),
  z.object({ kind: z.literal("cancelled") }),
]);

export const shotPlan = (size: PageSize) => {
  const tallest = Math.floor(SHOT_MAX_PIXELS / size.pixelRatio);
  const byStops = size.viewportHeight * SHOT_MAX_STOPS;
  const height = Math.max(size.viewportHeight, Math.min(size.scrollHeight, tallest, byStops));
  const stops: number[] = [];

  for (let top = 0; top < height; top += size.viewportHeight) {
    stops.push(Math.max(0, Math.min(top, height - size.viewportHeight)));
  }

  return { height, stops };
};

export const cropBox = (pick: AreaPick, frame: { width: number; height: number }) => {
  const scale = frame.width / pick.viewportWidth;
  const left = Math.max(0, Math.round(pick.x * scale));
  const top = Math.max(0, Math.round(pick.y * scale));
  const right = Math.min(frame.width, Math.round((pick.x + pick.width) * scale));
  const bottom = Math.min(frame.height, Math.round((pick.y + pick.height) * scale));

  return right - left < AREA_MIN_PX || bottom - top < AREA_MIN_PX
    ? null
    : { height: bottom - top, left, top, width: right - left };
};

export interface Frame {
  readonly width: number;
  readonly height: number;
}

export interface ShotDeps<F extends Frame> {
  readonly snap: () => Promise<F | null>;
  readonly measure: () => Promise<PageSize | null>;
  readonly scrollTo: (top: number) => Promise<number | null>;
  readonly holdStill: () => Promise<void>;
  readonly letGo: (scrollY: number) => Promise<void>;
  readonly stillShown: () => Promise<boolean>;
  readonly pause: (ms: number) => Promise<void>;
  readonly stitch: (
    size: { width: number; height: number },
    draw: (paint: (frame: F, top: number) => void) => Promise<void>,
  ) => Promise<Uint8Array<ArrayBuffer> | null>;
}

export const shootFullPage = async <F extends Frame>(deps: ShotDeps<F>) => {
  const size = await deps.measure();

  if (size === null) {
    return null;
  }

  const plan = shotPlan(size);
  const scale = size.pixelRatio;

  try {
    return await deps.stitch(
      {
        height: Math.round(plan.height * scale),
        width: Math.round(size.viewportWidth * scale),
      },
      async (paint) => {
        for (const [index, stop] of plan.stops.entries()) {
          const at = await deps.scrollTo(stop);

          if (at === null || !(await deps.stillShown())) {
            throw new Error("the tab scrolled away from its shot");
          }

          if (index === 1) {
            await deps.holdStill();
          }

          await deps.pause(CAPTURE_GAP_MS);
          const frame = await deps.snap();

          if (frame === null) {
            throw new Error("the tab gave no frame");
          }

          paint(frame, Math.round(at * scale));
        }
      },
    );
  } catch {
    return null;
  } finally {
    await deps.letGo(size.scrollY);
  }
};

export const fitsWorkspace = (bytes: Uint8Array) => bytes.length <= BLOB_MAX_BYTES;
