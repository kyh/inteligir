/** A call the vault can't do. The message says why, in words for whoever asked. */
export class RefusalError extends Error {
  override readonly name = "RefusalError";
}
