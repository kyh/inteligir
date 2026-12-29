/**
 * X gave nothing, and why, in words for the site's owner. `signedOut` when X takes this site's sign-in
 * no more, which only its owner can mend.
 */
export class XRefusalError extends Error {
  override readonly name = "XRefusalError";
  readonly signedOut: boolean;

  constructor(message: string, options: { cause?: unknown; signedOut?: boolean } = {}) {
    super(message, { cause: options.cause });
    this.signedOut = options.signedOut ?? false;
  }
}
