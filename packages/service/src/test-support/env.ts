/** Sets variables for this suite's process, before the service's `env.ts` reads them. */
export const setSuiteEnv = (values: Readonly<Record<string, string>>) => {
  Object.assign(process.env, values);
};

/** The developer's own Blob token, which `suite-env` moves aside: only the store's contract spends it. */
export const suiteBlobToken = () => (process.env.SUITE_BLOB_READ_WRITE_TOKEN ?? "").trim();

export const setSuiteBlobToken = () => {
  process.env.SUITE_BLOB_READ_WRITE_TOKEN = process.env.BLOB_READ_WRITE_TOKEN ?? "";
  process.env.BLOB_READ_WRITE_TOKEN = "";
};
