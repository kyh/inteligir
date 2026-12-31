/** Why the model gave nothing, in words for the owner. */
export class ModelRefusalError extends Error {
  override readonly name = "ModelRefusalError";
}
