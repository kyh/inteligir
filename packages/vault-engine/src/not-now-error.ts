import { RefusalError } from "./refusal-error.ts";

/** A refusal when nothing is wrong with the call and a later one may be taken. */
export class NotNowError extends RefusalError {
  override readonly name = "NotNowError";
}
