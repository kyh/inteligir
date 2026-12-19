import { isShareHandoff } from "#/files/share-payload.ts";

export const redirectSystemPath = ({ path }: { path: string; initial: boolean }) =>
  isShareHandoff(path) ? "/" : path;
