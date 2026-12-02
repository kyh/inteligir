import { afterEach, beforeEach, mock } from "node:test";
import type { Mock } from "node:test";
import { format } from "node:util";

let errors: Mock<typeof console.error> | null = null;

beforeEach(() => {
  errors = mock.method(console, "error");
});

afterEach(() => {
  const logged = (errors?.mock.calls ?? []).map(({ arguments: args }) => format(...args));
  errors?.mock.restore();
  errors = null;

  if (logged.length > 0) {
    throw new Error(
      `the test logged ${String(logged.length)} console.error:\n${logged.join("\n")}`,
    );
  }
});
