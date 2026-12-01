import { describe, expect, it } from "vitest";

import { printable } from "./output.ts";
import { UsageError } from "./tool-args.ts";

const ANSWER = {
  hits: [
    { id: "a", title: "Tulips" },
    { id: "b", title: "Roses" },
  ],
  cursor: null,
};

describe("--field", () => {
  it("walks a dotted path, by [n] or .n, counting a negative index from the end", () => {
    expect(printable(ANSWER, "hits[0].title")).toBe("Tulips");
    expect(printable(ANSWER, "hits.1.id")).toBe("b");
    expect(printable(ANSWER, "hits[-1].title")).toBe("Roses");
    expect(printable(ANSWER, "cursor")).toBe("null");
    expect(printable(ANSWER, "hits[0]")).toBe(JSON.stringify(ANSWER.hits[0], null, 2));
  });

  it("refuses a path that names nothing", () => {
    expect(() => printable(ANSWER, "hits[5].title")).toThrow(UsageError);
    expect(() => printable(ANSWER, "nope")).toThrow(UsageError);
  });

  it("prints the whole answer as JSON without one", () => {
    expect(printable(ANSWER, null)).toBe(JSON.stringify(ANSWER, null, 2));
  });
});
