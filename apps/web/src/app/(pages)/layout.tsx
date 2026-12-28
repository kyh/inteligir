import { connection } from "next/server";

export const instant = false;

/** Every page is rendered for its own request, whose nonce its scripts carry. */
const PagesLayout = async ({ children }: LayoutProps<"/">) => {
  await connection();

  return await children;
};

export default PagesLayout;
