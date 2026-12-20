declare module "single-file-core/single-file.js" {
  export const getPageData: (
    options: Readonly<Record<string, boolean | number | string>>,
  ) => Promise<{ readonly content: unknown }>;
}
