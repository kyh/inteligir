import { JsonLd } from "#/components/json-ld.tsx";
import { MarkdownPage } from "#/components/markdown-page.tsx";
import { PAGES } from "#/lib/page-meta.ts";
import { pageMetadata } from "#/lib/page-metadata.ts";
import { aboutMarkdown } from "#/lib/site-content.ts";
import { pageGraph } from "#/lib/structured-data.ts";

export const metadata = pageMetadata(PAGES.about);

const AboutPage = () => (
  <>
    <JsonLd graph={pageGraph(PAGES.about)} />
    <MarkdownPage markdown={aboutMarkdown} />
  </>
);

export default AboutPage;
