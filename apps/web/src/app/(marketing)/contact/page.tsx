import { JsonLd } from "#/components/json-ld.tsx";
import { MarkdownPage } from "#/components/markdown-page.tsx";
import { PAGES } from "#/lib/page-meta.ts";
import { pageMetadata } from "#/lib/page-metadata.ts";
import { contactMarkdown } from "#/lib/site-content.ts";
import { pageGraph } from "#/lib/structured-data.ts";

export const metadata = pageMetadata(PAGES.contact);

const ContactPage = () => (
  <>
    <JsonLd graph={pageGraph(PAGES.contact)} />
    <MarkdownPage markdown={contactMarkdown} />
  </>
);

export default ContactPage;
