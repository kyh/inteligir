import { resolveWebUrl } from "./web-url.ts";

/** Wide enough for a note on any screen; past it a page's largest copy is only weight. */
const WIDE_ENOUGH = 1600;

const CANDIDATE = /(?<url>\S*[^\s,])(?:\s+(?<size>[\d.]+)(?<unit>[wx]))?\s*(?:,|$)/gu;

const candidatesOf = (srcset: string) =>
  [...srcset.matchAll(CANDIDATE)].flatMap(({ groups }) => {
    const url = groups?.url;

    if (url === undefined) {
      return [];
    }

    const size = Number(groups?.size ?? 1);

    // A density says nothing of a width; twice a phone's column is a fair guess at one.
    return [{ url, width: groups?.unit === "w" ? size : size * 800 }];
  });

/** The one address an image is read from: the smallest copy that is wide enough, else the widest. */
export const imageSource = (image: Element, baseUrl: string) => {
  const sized = candidatesOf(image.getAttribute("srcset") ?? "")
    .toSorted((a, b) => a.width - b.width)
    .flatMap(({ url, width }) => {
      const resolved = resolveWebUrl(url, baseUrl);

      return resolved === null ? [] : [{ url: resolved, width }];
    });

  const best = sized.find(({ width }) => width >= WIDE_ENOUGH) ?? sized.at(-1);

  return best?.url ?? resolveWebUrl(image.getAttribute("src") ?? "", baseUrl);
};
