import { DefaultSandbox, defineSandbox } from "eve/sandbox";

/** A session is made before its first message, and eve would start a sandbox for each one made that way. At 0 it
 *  starts only when a turn needs it. */
export const environment = DefaultSandbox.environment({ idleTimeoutMs: 0 });

export default defineSandbox(async () => await environment.open());
