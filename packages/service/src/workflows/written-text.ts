const ADDRESS = /\bhttps?:\/\/[^\s<>"'`|\\)\]}]+/giu;

const REFUSED: readonly (readonly [RegExp, string])[] = [
  [
    /\b(?!https?:)[a-z][\w+.-]*:\/\/\S*|\b(?:data|javascript|mailto|vbscript):\S*|\]\(\s*<?\/\/\S*/giu,
    "Link only to web addresses.",
  ],
  // WARNING: Obsidian loads any picture a note shows, so its address could carry off what other notes say.
  [/!\[(?!\[).*|!\[\[[^\]]*\]\]\s*\(.*/gu, "Show pictures of the vault alone, as ![[name]]."],
  [/<(?:[/!?]|(?!https?:\/\/)[a-z]).*|&(?:#|[a-z]+;).*/giu, "Write Markdown without HTML."],
  [
    /(?:`{3,}|~{3,})[ \t]*\{?(?:button|dataview|js-engine|query|run-|tasks|templater).*|`\s*\$?=.*|<%.*/giu,
    "Write nothing that a plugin would run.",
  ],
];

/**
 * Why a model may not leave a note as `next`, which was `before`, or null. It read strangers' words,
 * and those could have it carry what other notes say out of the vault: in an address that Obsidian
 * loads, or one made up to be opened. So it adds only addresses it was shown, in `seen`, and nothing
 * that loads or runs.
 */
export const refusedText = (next: string, { before, seen }: { before: string; seen: string }) => {
  for (const [pattern, reason] of REFUSED) {
    if ([...next.matchAll(pattern)].some(([found]) => !before.includes(found))) {
      return reason;
    }
  }

  const unseen = [...next.matchAll(ADDRESS)]
    .map(([address]) => address.replace(/[.,;:!?*_]+$/u, ""))
    .find((address) => !seen.includes(address) && !before.includes(address));

  return unseen === undefined ? null : `Link only to addresses you were shown, not ${unseen}.`;
};
