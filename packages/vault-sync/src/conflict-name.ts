/** What a file kept twice is named: after where its other version came from, and the day. */
export const conflictName = (path: string, device: string, count: number) => {
  const from = device.replaceAll(/[\\/:*?"<>|#^[\]\p{Cc}]/gu, " ").trim();
  const extension = /[^/](?<extension>\.[^./]+)$/u.exec(path)?.groups?.extension ?? "";
  const dot = path.length - extension.length;
  const day = new Date().toISOString().slice(0, 10);
  const more = count === 1 ? "" : ` ${String(count)}`;

  return `${path.slice(0, dot)} (conflict from ${from} ${day}${more})${path.slice(dot)}`;
};
