import { PublishedEntry } from "#/components/published-page.tsx";

// Drawn whole before answering, so a link that's down answers 404 rather than a 200 page.
const PublishedRootPage = async ({ params }: PageProps<"/p/[slug]">) => {
  const { slug } = await params;

  return <PublishedEntry fileId={null} slug={slug} />;
};

export default PublishedRootPage;
