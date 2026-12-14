import { deferred } from "@repo/contract/deferred";

export const oneAtATime = <A extends readonly unknown[]>(run: (...args: A) => Promise<void>) => {
  let running: Promise<void> | undefined;
  let again = false;

  const drain = async (args: A) => {
    try {
      do {
        again = false;
        await run(...args);
      } while (again);
    } finally {
      running = undefined;
    }
  };

  return async (...args: A) => {
    if (running !== undefined) {
      again = true;

      await running;

      return;
    }

    const done = deferred();
    running = done.promise;
    done.resolve(drain(args));

    await done.promise;
  };
};
