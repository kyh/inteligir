import { JsonLd } from "#/components/json-ld.tsx";
import { MarkdownPage } from "#/components/markdown-page.tsx";
import { LEGAL_DOCS } from "#/lib/legal-docs.ts";
import { PAGES, statedDate } from "#/lib/page-meta.ts";
import { pageMetadata } from "#/lib/page-metadata.ts";
import { pageGraph } from "#/lib/structured-data.ts";

const dated = { dateModified: statedDate(LEGAL_DOCS.privacy) };

export const metadata = pageMetadata(PAGES.privacy, dated);

const PrivacyPage = () => (
  <>
    <JsonLd graph={pageGraph(PAGES.privacy, dated)} />
    <MarkdownPage markdown={LEGAL_DOCS.privacy} />
  </>
);

export default PrivacyPage;
