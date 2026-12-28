const HEADLINE_MAX = 80;

/** A title for a post that has none: how its text begins, without its links. */
export const headline = (text: string) => {
  const line =
    text
      .replaceAll(/https?:\/\/\S+/gu, "")
      .split("\n")
      .map((part) => part.replaceAll(/\s+/gu, " ").trim())
      .find((part) => part !== "") ?? "";

  if (line.length <= HEADLINE_MAX) {
    return line;
  }

  const cut = line.slice(0, HEADLINE_MAX);
  const space = cut.lastIndexOf(" ");

  return `${(space > HEADLINE_MAX / 2 ? cut.slice(0, space) : cut).replace(/[\uD800-\uDBFF]$/u, "").trimEnd()}…`;
};
