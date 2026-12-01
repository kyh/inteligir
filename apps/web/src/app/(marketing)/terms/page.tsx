import { JsonLd } from "#/components/json-ld.tsx";
import { MarkdownPage } from "#/components/markdown-page.tsx";
import { LEGAL_DOCS } from "#/lib/legal-docs.ts";
import { PAGES, statedDate } from "#/lib/page-meta.ts";
import { pageMetadata } from "#/lib/page-metadata.ts";
import { pageGraph } from "#/lib/structured-data.ts";

const dated = { dateModified: statedDate(LEGAL_DOCS.terms) };

export const metadata = pageMetadata(PAGES.terms, dated);

const TermsPage = () => (
  <>
    <JsonLd graph={pageGraph(PAGES.terms, dated)} />
    <MarkdownPage markdown={LEGAL_DOCS.terms} />
  </>
);

export default TermsPage;
