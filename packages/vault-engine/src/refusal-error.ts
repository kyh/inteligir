/** Something the caller asked for that can't be done, in words written for them to read. */
export class RefusalError extends Error {
  override readonly name: string = "RefusalError";
}
