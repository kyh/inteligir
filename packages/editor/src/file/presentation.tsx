import { Plate, usePlateEditor } from "platejs/react";
import type { TElement } from "platejs";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, XClose } from "@untitledui/icons";

import { Button } from "@repo/ui/components/button";

import { Editor } from "@repo/editor/editor-chrome";
import { slidesOf } from "@repo/editor/headless/slides";
import { NestedEditorProvider } from "@repo/editor/nested-editor";
import type { NestedEditorParts } from "@repo/editor/nested-editor";

const NEXT_KEYS = new Set(["ArrowRight", "ArrowDown", "PageDown", " "]);
const PREVIOUS_KEYS = new Set(["ArrowLeft", "ArrowUp", "PageUp"]);

// A tap on a link or a toggle inside a slide does its own thing rather than stepping.
const CONTROLS = "a, button, input, summary, [role=button], [role=checkbox]";

const Slide = ({ blocks, parts }: { blocks: TElement[]; parts: NestedEditorParts }) => {
  const editor = usePlateEditor({
    components: parts.components,
    override: parts.override,
    plugins: [...parts.plugins],
    value: blocks,
  });

  return (
    <NestedEditorProvider parts={{ ...parts, depth: parts.depth + 1 }}>
      <Plate editor={editor} readOnly>
        <Editor readOnly className="min-h-0 px-0 pt-0 sm:px-0" />
      </Plate>
    </NestedEditorProvider>
  );
};

const enterFullscreen = async () => {
  // A browser that can't (the iPhone's web view) shows the same page over the window instead.
  await Promise.allSettled([document.documentElement.requestFullscreen()]);
};

const leaveFullscreen = async () => {
  if (document.fullscreenElement !== null) {
    await Promise.allSettled([document.exitFullscreen()]);
  }
};

/**
 * The note full screen, a slide at a time, from the blocks it had when it opened: arrows, space
 * or a tap on either side step, Escape leaves.
 */
export const Presentation = ({
  blocks,
  parts,
  onClose,
}: {
  readonly blocks: readonly TElement[];
  readonly parts: NestedEditorParts;
  readonly onClose: () => void;
}) => {
  const slides = slidesOf(blocks);
  const [chosen, setChosen] = useState(0);
  const last = Math.max(0, slides.length - 1);
  // A slide taken away by an edit from another device leaves the last one showing.
  const at = Math.min(chosen, last);

  const step = (by: number) => {
    setChosen(Math.min(last, Math.max(0, at + by)));
  };

  const close = () => {
    void leaveFullscreen();
    onClose();
  };

  useEffect(() => {
    void enterFullscreen();

    // Caught on the way down and stopped there, so the note behind never moves or closes.
    const onKey = (event: KeyboardEvent) => {
      const handled =
        event.key === "Escape" || NEXT_KEYS.has(event.key) || PREVIOUS_KEYS.has(event.key);

      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }

      if (event.key === "Escape") {
        close();
      } else if (NEXT_KEYS.has(event.key)) {
        step(1);
      } else if (PREVIOUS_KEYS.has(event.key)) {
        step(-1);
      }
    };

    // Leaving full screen from the browser's own control ends the presentation too.
    const onFullscreen = () => {
      if (document.fullscreenElement === null) {
        onClose();
      }
    };

    window.addEventListener("keydown", onKey, { capture: true });
    document.addEventListener("fullscreenchange", onFullscreen);

    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  });

  const slide = slides[at];

  return createPortal(
    <dialog
      open
      aria-modal
      aria-label="Presentation"
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none flex-col border-0 bg-background p-0 text-foreground"
    >
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- the arrow keys step on the window; a tap is the touch way to the same */}
      <div
        className="flex min-h-0 flex-1 cursor-default items-center justify-center overflow-y-auto px-8 pt-[max(3rem,env(safe-area-inset-top))] pb-12"
        onClick={(event) => {
          const { target } = event;

          if (target instanceof Element && target.closest(CONTROLS) !== null) {
            return;
          }

          const { left, width } = event.currentTarget.getBoundingClientRect();

          step(event.clientX - left < width / 3 ? -1 : 1);
        }}
      >
        {/* Slides read from across a room: the note drawn half again as large. */}
        <div className="w-full max-w-2xl [zoom:1.5]">
          {slide === undefined ? (
            <p className="text-center text-muted-foreground">This note has nothing to show yet.</p>
          ) : (
            <Slide key={at} blocks={slide} parts={parts} />
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button variant="ghost" size="icon" aria-label="Stop presenting" onClick={close}>
          <XClose />
        </Button>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous slide"
            disabled={at === 0}
            onClick={() => {
              step(-1);
            }}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-14 text-center text-caption text-muted-foreground tabular-nums">
            {slides.length === 0 ? "0 / 0" : `${at + 1} / ${slides.length}`}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next slide"
            disabled={at >= last}
            onClick={() => {
              step(1);
            }}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
};
