type ReleaseNotes = { ok: true; notes: string } | { ok: false; reason: string };

export const releaseNotes: (changelog: string, version: string) => ReleaseNotes = (
  changelog,
  version,
) => {
  const lines = changelog.split("\n");
  const top = lines.findIndex((line) => line.startsWith("## "));
  const topLine = lines[top];

  if (topLine === undefined) {
    return { ok: false, reason: "CHANGELOG.md has no section" };
  }

  const heading = topLine.slice("## ".length).trim();

  if (!heading.startsWith(`${version} — `)) {
    return {
      ok: false,
      reason: `the top section of CHANGELOG.md is "${heading}", not this release: title it "${version} — <YYYY-MM-DD>" before releasing ${version}`,
    };
  }

  const next = lines.findIndex((line, index) => index > top && line.startsWith("## "));

  const notes = lines
    .slice(top + 1, next === -1 ? lines.length : next)
    .join("\n")
    .trim();

  if (notes === "") {
    return { ok: false, reason: `the ${version} section of CHANGELOG.md is empty` };
  }

  return { ok: true, notes };
};
