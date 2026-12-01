import { describe, expect, it } from "vitest";

import { shownCode, typedCode } from "./command-sign-in.ts";

describe(shownCode, () => {
  it("splits an eight-letter code in two, however it was typed", () => {
    expect(shownCode("WWQYSYBT")).toBe("WWQY-SYBT");
    expect(shownCode("wwqy sybt")).toBe("WWQY-SYBT");
  });

  it("leaves a code of another length whole", () => {
    expect(shownCode("abc")).toBe("ABC");
  });
});

describe(typedCode, () => {
  it("keeps only the letters and digits, in capitals", () => {
    expect(typedCode(" wwqy-sybt ")).toBe("WWQYSYBT");
  });
});
