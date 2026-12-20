import { notFound } from "next/navigation";
import { z } from "zod";

import { PublishedEntry } from "#/components/published-page.tsx";

export const instant = false;

const PublishedFilePage = async ({ params }: PageProps<"/p/[slug]/[fileId]">) => {
  const { fileId, slug } = await params;
  const id = z.uuid().safeParse(fileId);

  if (!id.success) {
    notFound();
  }

  return <PublishedEntry fileId={id.data} slug={slug} />;
};

export default PublishedFilePage;
