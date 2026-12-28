import { errorFields } from "./log.ts";

type Defer = (task: () => Promise<void>) => void;

declare global {
  // WARNING: a module variable set in apps/web's register() never reaches its routes, which Next bundles apart
  var deferServiceBackground: Defer | undefined;
}

/** Has work past a response keep its function alive: Next's `after`, which only the site has. */
export const deferBackgroundWith = (after: Defer) => {
  globalThis.deferServiceBackground = after;
};

const guarded = async (task: () => Promise<void>, label: string) => {
  try {
    await task();
  } catch (error) {
    console.error({ event: "background-failed", label, ...errorFields(error) });
  }
};

/** Starts `task` now and answers without waiting for it. */
export const startBackground = (task: () => Promise<void>, label: string) => {
  const running = guarded(task, label);

  try {
    globalThis.deferServiceBackground?.(async () => {
      await running;
    });
  } catch {
    // Outside a request there is no response to outlive.
    void running;
  }
};
