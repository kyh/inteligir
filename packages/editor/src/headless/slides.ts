import { KEYS } from "platejs";

interface Block {
  readonly type: string;
}

/**
 * A note as slides: each top-level heading 1 starts one, and a divider ends one without showing.
 * Blocks before the first heading make the opening slide.
 */
export const slidesOf = <Shown extends Block>(blocks: readonly Shown[]) => {
  const slides: Shown[][] = [[]];

  for (const block of blocks) {
    const last = slides.at(-1);

    if (
      block.type === KEYS.hr ||
      (block.type === KEYS.h1 && last !== undefined && last.length > 0)
    ) {
      slides.push([]);
    }

    if (block.type !== KEYS.hr) {
      slides.at(-1)?.push(block);
    }
  }

  return slides.filter((slide) => slide.length > 0);
};
