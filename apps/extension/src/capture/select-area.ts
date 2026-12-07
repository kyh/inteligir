export const AREA_HINT = "Drag over what to capture. Esc cancels.";
const AREA_DEADLINE_MS = 120_000;

const MIN_SIDE = 4;
const AREA_HOST = "data-inteligir-area";

const STYLES = `
  :host { all: initial; }
  .shade { position: fixed; inset: 0; background: rgb(0 0 0 / 0.35); cursor: crosshair; }
  .shade[data-picking] { background: transparent; }
  .box {
    position: fixed; display: none; box-sizing: border-box;
    border: 1.5px solid #6b97ff; border-radius: 2px;
    box-shadow: 0 0 0 100vmax rgb(0 0 0 / 0.35);
    pointer-events: none;
  }
  .shade[data-picking] .box { display: block; }
  .pill {
    position: fixed; padding: 6px 10px; border-radius: 8px;
    background: rgb(20 20 20 / 0.88); color: #fff;
    font: 13px/1.2 Inter, system-ui, sans-serif; white-space: nowrap; pointer-events: none;
  }
  .hint { top: 16px; left: 50%; transform: translateX(-50%); }
  .shade[data-picking] .hint { display: none; }
  .size { display: none; }
  .shade[data-picking] .size { display: block; }
`;

export interface AreaPick {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly viewportWidth: number;
}

type AreaAnswer =
  | { readonly kind: "picked"; readonly pick: AreaPick }
  | { readonly kind: "cancelled" };

const CANCELLED: AreaAnswer = { kind: "cancelled" };

type AreaWindow = Pick<Window, "innerWidth" | "requestAnimationFrame"> & EventTarget;

const painted = async (win: AreaWindow) => {
  // oxlint-disable-next-line promise/avoid-new -- a frame answers through a callback, which only a promise hands to an await
  await new Promise((resolve) => {
    win.requestAnimationFrame(() => {
      win.requestAnimationFrame(resolve);
    });
  });
};

const element = (doc: Document, className: string) => {
  const made = doc.createElement("div");
  made.className = className;

  return made;
};

export const selectArea = async (doc: Document, win: AreaWindow) => {
  if (doc.querySelector(`[${AREA_HOST}]`) !== null) {
    return CANCELLED;
  }

  const host = doc.createElement("div");
  host.toggleAttribute(AREA_HOST, true);
  const root = host.attachShadow({ mode: "open" });
  const style = doc.createElement("style");
  style.textContent = STYLES;
  const shade = element(doc, "shade");
  const box = element(doc, "box");
  const hint = element(doc, "pill hint");
  const size = element(doc, "pill size");
  hint.textContent = AREA_HINT;
  shade.append(box, hint, size);
  root.append(style, shade);
  host.style.setProperty("position", "fixed");
  host.style.setProperty("inset", "0");
  host.style.setProperty("z-index", "2147483647");

  let start: { x: number; y: number } | null = null;
  let answer: AreaAnswer = CANCELLED;

  const span = (event: PointerEvent) => {
    const from = start ?? { x: event.clientX, y: event.clientY };

    return {
      height: Math.abs(event.clientY - from.y),
      viewportWidth: win.innerWidth,
      width: Math.abs(event.clientX - from.x),
      x: Math.min(event.clientX, from.x),
      y: Math.min(event.clientY, from.y),
    } satisfies AreaPick;
  };

  const draw = (pick: AreaPick) => {
    box.style.setProperty("left", `${String(pick.x)}px`);
    box.style.setProperty("top", `${String(pick.y)}px`);
    box.style.setProperty("width", `${String(pick.width)}px`);
    box.style.setProperty("height", `${String(pick.height)}px`);
    size.textContent = `${String(Math.round(pick.width))} × ${String(Math.round(pick.height))}`;
    size.style.setProperty("left", `${String(pick.x)}px`);
    size.style.setProperty("top", `${String(Math.max(8, pick.y - 36))}px`);
  };

  // oxlint-disable-next-line promise/avoid-new -- the person's drag answers through listeners, which only a promise hands back to executeScript
  const ended = new Promise<void>((resolve) => {
    const listening = new AbortController();
    const { signal } = listening;

    const finish = () => {
      clearTimeout(timer);
      listening.abort();
      resolve();
    };

    const timer = setTimeout(finish, AREA_DEADLINE_MS);

    shade.addEventListener(
      "pointerdown",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
        start = { x: event.clientX, y: event.clientY };
        shade.toggleAttribute("data-picking", true);
        draw(span(event));
      },
      { signal },
    );

    shade.addEventListener(
      "pointermove",
      (event) => {
        event.stopPropagation();

        if (start !== null) {
          draw(span(event));
        }
      },
      { signal },
    );

    shade.addEventListener(
      "pointerup",
      (event) => {
        event.stopPropagation();

        if (start === null) {
          return;
        }

        const pick = span(event);
        start = null;

        if (pick.width < MIN_SIDE || pick.height < MIN_SIDE) {
          shade.toggleAttribute("data-picking", false);

          return;
        }

        answer = { kind: "picked", pick };
        finish();
      },
      { signal },
    );

    win.addEventListener(
      "keydown",
      (event) => {
        if ("key" in event && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish();
        }
      },
      { capture: true, signal },
    );
  });

  doc.documentElement.append(host);
  await ended;
  host.remove();
  await painted(win);

  return answer;
};
