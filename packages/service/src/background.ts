import { errorFields } from "./log.ts";

type Defer = (task: () => Promise<void>) => void;

declare global {
  // WARNING: a module variable set in apps/web's register() never reaches its routes, which Next bundles apart
  var deferServiceBackground: Defer | undefined;
}

export const deferBackgroundWith = (after: Defer) => {
  globalThis.deferServiceBackground = after;
};

const defer: Defer = (task) => {
  if (globalThis.deferServiceBackground === undefined) {
    void task();
  } else {
    globalThis.deferServiceBackground(task);
  }
};

const guarded = (task: () => Promise<void>, label: string) => async () => {
  try {
    await task();
  } catch (error) {
    console.error({ event: "background-failed", label, ...errorFields(error) });
  }
};

export const scheduleBackground = (task: () => Promise<void>, label: string) => {
  const run = guarded(task, label);

  try {
    defer(run);
  } catch {
    void run();
  }
};

export const startBackground = (task: () => Promise<void>, label: string) => {
  const running = guarded(task, label)();

  try {
    defer(async () => {
      await running;
    });
  } catch {
    void running;
  }
};
