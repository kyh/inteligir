import { base64FromBytes } from "@repo/contract/bytes";
import { itemNameFromTitle, originalFileName } from "@repo/contract/items/item-name";
import { isWebUrl, urlHost } from "@repo/contract/items/item-url";
import { fieldLine } from "@repo/contract/items/saved-facts";
import { sniffMedia } from "@repo/contract/items/sniff-media";
import type { SniffedMedia } from "@repo/contract/items/sniff-media";

import type { Subject } from "../messages.ts";
import type { ShotKind } from "./menus.ts";

export interface SubjectTab {
  readonly id: number;
  readonly title: string | undefined;
  readonly url: string | undefined;
}

type MediaType = SniffedMedia["mediaType"];

const sniffedPicture = (bytes: Uint8Array) => {
  const sniffed = sniffMedia(bytes);

  return sniffed?.kind === "image" ? sniffed.mediaType : null;
};

const dataUrlOf = (bytes: Uint8Array, mediaType: MediaType) =>
  `data:${mediaType};base64,${base64FromBytes(bytes)}`;

export const pictureSubject = (bytes: Uint8Array, tab: SubjectTab, source: string) => {
  const mediaType = sniffedPicture(bytes);

  return mediaType === null
    ? null
    : ({
        dataUrl: dataUrlOf(bytes, mediaType),
        kind: "picture",
        name: originalFileName(source, mediaType),
        source: "image",
        tabId: tab.id,
        title: "",
      } satisfies Subject);
};

const pageName = (tab: SubjectTab) =>
  fieldLine(tab.title ?? null) ?? (tab.url === undefined ? null : urlHost(tab.url)) ?? "this page";

const shotTitle = (tab: SubjectTab) => `Screenshot of ${pageName(tab)}`;

const shotName = (tab: SubjectTab, mediaType: MediaType) =>
  `${itemNameFromTitle(shotTitle(tab)) ?? "Screenshot"}.${mediaType === "image/jpeg" ? "jpg" : "png"}`;

export const shotSubject = (bytes: Uint8Array, tab: SubjectTab, source: ShotKind) => {
  const mediaType = sniffedPicture(bytes);

  return mediaType === null
    ? null
    : ({
        dataUrl: dataUrlOf(bytes, mediaType),
        kind: "picture",
        name: shotName(tab, mediaType),
        source,
        tabId: tab.id,
        title: shotTitle(tab),
      } satisfies Subject);
};

export const pageSubject = (tab: SubjectTab) =>
  tab.url === undefined || !isWebUrl(tab.url)
    ? null
    : ({
        kind: "page",
        tabId: tab.id,
        title: fieldLine(tab.title ?? null) ?? "",
        url: tab.url,
      } satisfies Subject);
