/**
 * A plugin's source gave nothing, and why, in words for whoever connected it. `signedOut` when it takes
 * this site's sign-in no more, which only they can mend.
 */
export class PluginRefusalError extends Error {
  override readonly name = "PluginRefusalError";
  readonly signedOut: boolean;

  constructor(message: string, options: { cause?: unknown; signedOut?: boolean } = {}) {
    super(message, { cause: options.cause });
    this.signedOut = options.signedOut ?? false;
  }
}
