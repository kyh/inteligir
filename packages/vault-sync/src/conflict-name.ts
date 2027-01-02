/** What a file kept twice is named: after where its other version came from, and the day it is there. */
export const conflictName = (path: string, device: string, count: number) => {
  const from = device.replaceAll(/[\\/:*?"<>|#^[\]\p{Cc}]/gu, " ").trim();
  const extension = /[^/](?<extension>\.[^./]+)$/u.exec(path)?.groups?.extension ?? "";
  const dot = path.length - extension.length;
  const now = new Date();

  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

  const more = count === 1 ? "" : ` ${String(count)}`;

  return `${path.slice(0, dot)} (conflict from ${from} ${day}${more})${path.slice(dot)}`;
};
