export interface PageFacts {
  readonly author: string | null;
  readonly description: string | null;
  readonly images: readonly string[];
  readonly lang: string | null;
  readonly published: string | null;
  readonly site: string | null;
  readonly title: string | null;
}
