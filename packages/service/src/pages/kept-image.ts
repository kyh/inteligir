import { createHash } from "node:crypto";

import sharp from "sharp";

const MAX_EDGE = 1600;

const MIN_EDGE = 32;

const MAX_PIXELS = 50_000_000;
const MAX_FRAMES_PIXELS = 100_000_000;
const QUALITY = 78;

export interface KeptImage {
  /** Named by what it holds, so an image two pages share is one file in the vault. */
  readonly name: string;
  readonly bytes: Buffer;
}

/** An image as the vault keeps it: a WebP no wider than a note shows. Null for one not worth keeping. */
export const keptImage = async (bytes: Uint8Array) => {
  try {
    const {
      height,
      pages = 1,
      width,
    } = await sharp(bytes, {
      limitInputPixels: MAX_PIXELS,
    }).metadata();

    if (Math.max(width, height) < MIN_EDGE) {
      return null;
    }

    const animated = pages > 1 && width * height * pages <= MAX_FRAMES_PIXELS;

    const shrunk = await sharp(bytes, {
      animated,
      limitInputPixels: animated ? MAX_FRAMES_PIXELS : MAX_PIXELS,
    })
      .rotate()
      .resize({ fit: "inside", height: MAX_EDGE, width: MAX_EDGE, withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer();

    const name = `${createHash("sha256").update(shrunk).digest("hex").slice(0, 16)}.webp`;

    return { bytes: shrunk, name } satisfies KeptImage;
  } catch {
    return null;
  }
};
